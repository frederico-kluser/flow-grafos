import { generateId } from '../core/id';
import type { ChatMessage, LearningEvent, LearningEventType, MapProject } from '../core/types';
import { db } from './db';

export interface MapSummary {
  id: string;
  name: string;
  topic: string;
  lastModified: number;
  nodeCount: number;
}

export async function listMaps(): Promise<MapSummary[]> {
  const projects = await db.projects.orderBy('lastModified').reverse().toArray();
  return projects.map((p) => ({
    id: p.id,
    name: p.name,
    topic: p.topic,
    lastModified: p.lastModified,
    nodeCount: p.nodes.length,
  }));
}

export async function createMap(name: string, topic: string): Promise<MapProject> {
  const now = Date.now();
  const project: MapProject = {
    id: generateId(),
    name,
    topic,
    createdAt: now,
    lastModified: now,
    nodes: [],
    edges: [],
    meta: {},
  };
  await db.projects.put(project);
  await appendEvent(project.id, 'map.created', { topic, name });
  return project;
}

export async function loadMap(id: string): Promise<MapProject | undefined> {
  return db.projects.get(id);
}

export async function loadEvents(mapId: string): Promise<LearningEvent[]> {
  return db.events.where('[mapId+ts]').between([mapId, 0], [mapId, Infinity]).toArray();
}

export async function loadMessages(mapId: string): Promise<ChatMessage[]> {
  return db.messages.where('[mapId+ts]').between([mapId, 0], [mapId, Infinity]).toArray();
}

export async function saveProject(project: MapProject): Promise<void> {
  await db.projects.put({ ...project, lastModified: Date.now() });
}

const pendingSaves = new Map<string, { timer: ReturnType<typeof setTimeout>; project: MapProject }>();

/** Autosave com debounce de 1s por mapa (padrão herdado do app legado). */
export function saveProjectDebounced(project: MapProject, delayMs = 1000): void {
  const existing = pendingSaves.get(project.id);
  if (existing) clearTimeout(existing.timer);
  pendingSaves.set(project.id, {
    project,
    timer: setTimeout(() => {
      pendingSaves.delete(project.id);
      void saveProject(project);
    }, delayMs),
  });
}

/** Persiste imediatamente qualquer save pendente (beforeunload). */
export function flushPendingSaves(): void {
  for (const { timer, project } of pendingSaves.values()) {
    clearTimeout(timer);
    void saveProject(project);
  }
  pendingSaves.clear();
}

export async function renameMap(id: string, name: string): Promise<void> {
  await db.projects.update(id, { name, lastModified: Date.now() });
}

export async function deleteMap(id: string): Promise<void> {
  const pending = pendingSaves.get(id);
  if (pending) {
    clearTimeout(pending.timer);
    pendingSaves.delete(id);
  }
  await db.transaction('rw', db.projects, db.events, db.messages, async () => {
    await db.projects.delete(id);
    await db.events.where('mapId').equals(id).delete();
    await db.messages.where('mapId').equals(id).delete();
  });
}

export async function appendEvent(
  mapId: string,
  type: LearningEventType,
  payload: Record<string, unknown>,
): Promise<LearningEvent> {
  const event: LearningEvent = { id: generateId(), mapId, ts: Date.now(), type, payload };
  await db.events.put(event);
  return event;
}

export async function putMessage(message: ChatMessage): Promise<void> {
  await db.messages.put(message);
}

export async function deleteMessage(id: string): Promise<void> {
  await db.messages.delete(id);
}

/* ---------- Export / Import ---------- */

export interface MapBundle {
  format: 'mapa-vivo-export';
  version: 1;
  project: MapProject;
  events: LearningEvent[];
  messages: ChatMessage[];
}

export async function exportMapBundle(mapId: string): Promise<MapBundle | null> {
  const project = await loadMap(mapId);
  if (!project) return null;
  return {
    format: 'mapa-vivo-export',
    version: 1,
    project,
    events: await loadEvents(mapId),
    messages: await loadMessages(mapId),
  };
}

/**
 * Importa um bundle exportado. Se o id já existir, gera um id novo para o
 * mapa (e reaponta eventos/mensagens), preservando o conteúdo.
 */
export async function importMapBundle(raw: unknown): Promise<MapProject> {
  const bundle = raw as Partial<MapBundle>;
  if (
    !bundle ||
    bundle.format !== 'mapa-vivo-export' ||
    !bundle.project ||
    !Array.isArray(bundle.project.nodes) ||
    !Array.isArray(bundle.project.edges)
  ) {
    throw new Error('Arquivo inválido: não é um export do Mapa Vivo.');
  }
  const project: MapProject = { ...bundle.project, meta: bundle.project.meta ?? {} };
  const events = (bundle.events ?? []).slice();
  const messages = (bundle.messages ?? []).slice();

  const collision = await db.projects.get(project.id);
  const mapId = collision ? generateId() : project.id;
  project.id = mapId;
  if (collision) project.name = `${project.name} (importado)`;

  await db.transaction('rw', db.projects, db.events, db.messages, async () => {
    await db.projects.put({ ...project, lastModified: Date.now() });
    for (const e of events) await db.events.put({ ...e, id: generateId(), mapId });
    for (const m of messages) await db.messages.put({ ...m, id: generateId(), mapId });
  });
  return project;
}

/** Apaga TODOS os dados do app (zona de perigo das configurações). */
export async function wipeAllData(): Promise<void> {
  for (const { timer } of pendingSaves.values()) clearTimeout(timer);
  pendingSaves.clear();
  await db.transaction('rw', db.projects, db.events, db.messages, async () => {
    await db.projects.clear();
    await db.events.clear();
    await db.messages.clear();
  });
}
