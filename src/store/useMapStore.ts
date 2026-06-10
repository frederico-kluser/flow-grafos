import { create } from 'zustand';
import { LS_KEYS, UNDO_STACK_LIMIT } from '../core/constants';
import { foldRollingSummary } from '../core/events';
import { ensureCard } from '../core/fsrs';
import { layoutGraph, positionNewNodes } from '../core/layout';
import { applyOps } from '../core/ops/apply';
import type { GraphOp } from '../core/ops/schema';
import type { ConceptEdge, ConceptNode, LearningEvent, MapMeta, MapProject } from '../core/types';
import * as repo from '../db/repo';
import type { MapSummary } from '../db/repo';

export type PatchOrigin = 'ai' | 'user' | 'proposal' | 'undo' | 'redo';

interface OpBatch {
  forward: GraphOp[];
  inverse: GraphOp[];
}

export type PanelTab = 'chat' | 'node' | 'review';

interface MapState {
  ready: boolean;
  mapId: string | null;
  mapName: string;
  topic: string;
  mapCreatedAt: number;
  mapsIndex: MapSummary[];
  nodes: ConceptNode[];
  edges: ConceptEdge[];
  meta: MapMeta;
  events: LearningEvent[];
  undoStack: OpBatch[];
  redoStack: OpBatch[];
  /** Ids adicionados no último patch (animação de entrada escalonada). */
  lastAddedIds: string[];
  /** Liga a transição CSS durante relayout programático. */
  animatingLayout: boolean;
  selectedNodeId: string | null;
  panelTab: PanelTab;

  init: () => Promise<void>;
  refreshIndex: () => Promise<void>;
  createMap: (name: string, topic: string) => Promise<string>;
  switchMap: (id: string) => Promise<void>;
  renameMap: (id: string, name: string) => Promise<void>;
  deleteMap: (id: string) => Promise<void>;

  applyPatch: (ops: GraphOp[], origin: PatchOrigin) => { applied: GraphOp[]; errors: string[] };
  /** Registra um evento de trajetória (chat, revisão, propostas…). */
  logEvent: (type: LearningEvent['type'], payload: Record<string, unknown>) => void;
  undo: () => void;
  redo: () => void;
  setNodePosition: (id: string, position: { x: number; y: number }) => void;
  relayoutAll: () => void;
  acceptSuggestion: (nodeId: string) => void;
  dismissSuggestion: (nodeId: string) => void;
  applyReview: (nodeId: string, outcome: Partial<ConceptNode>, rating: string) => void;

  selectNode: (id: string | null) => void;
  setPanelTab: (tab: PanelTab) => void;
}

export const useMapStore = create<MapState>((set, get) => {
  const persist = () => {
    const s = get();
    if (!s.mapId) return;
    repo.saveProjectDebounced({
      id: s.mapId,
      name: s.mapName,
      topic: s.topic,
      createdAt: s.mapCreatedAt,
      lastModified: Date.now(),
      nodes: s.nodes,
      edges: s.edges,
      meta: s.meta,
    });
  };

  const logEvents = (drafts: { type: LearningEvent['type']; payload: Record<string, unknown> }[]) => {
    const { mapId } = get();
    if (!mapId) return;
    for (const draft of drafts) {
      void repo.appendEvent(mapId, draft.type, draft.payload).then((event) => {
        set((s) => {
          const events = [...s.events, event];
          const meta = foldRollingSummary(events, s.meta);
          return meta === s.meta ? { events } : { events, meta };
        });
      });
    }
  };

  const loadProject = async (project: MapProject) => {
    const events = await repo.loadEvents(project.id);
    try {
      localStorage.setItem(LS_KEYS.lastMapId, project.id);
    } catch {
      /* sem localStorage */
    }
    set({
      mapId: project.id,
      mapName: project.name,
      topic: project.topic,
      mapCreatedAt: project.createdAt,
      nodes: positionNewNodes(project.nodes, project.edges),
      edges: project.edges,
      meta: project.meta,
      events,
      undoStack: [],
      redoStack: [],
      lastAddedIds: [],
      selectedNodeId: null,
      panelTab: 'chat',
    });
  };

  return {
    ready: false,
    mapId: null,
    mapName: '',
    topic: '',
    mapCreatedAt: 0,
    mapsIndex: [],
    nodes: [],
    edges: [],
    meta: {},
    events: [],
    undoStack: [],
    redoStack: [],
    lastAddedIds: [],
    animatingLayout: false,
    selectedNodeId: null,
    panelTab: 'chat',

    init: async () => {
      if (get().ready) return;
      const mapsIndex = await repo.listMaps();
      let lastId: string | null = null;
      try {
        lastId = localStorage.getItem(LS_KEYS.lastMapId);
      } catch {
        /* sem localStorage */
      }
      const toOpen = mapsIndex.find((m) => m.id === lastId) ?? mapsIndex[0];
      if (toOpen) {
        const project = await repo.loadMap(toOpen.id);
        if (project) await loadProject(project);
      }
      set({ ready: true, mapsIndex });
    },

    refreshIndex: async () => {
      set({ mapsIndex: await repo.listMaps() });
    },

    createMap: async (name, topic) => {
      const project = await repo.createMap(name, topic);
      await loadProject(project);
      await get().refreshIndex();
      return project.id;
    },

    switchMap: async (id) => {
      if (id === get().mapId) return;
      const project = await repo.loadMap(id);
      if (project) await loadProject(project);
    },

    renameMap: async (id, name) => {
      await repo.renameMap(id, name);
      if (get().mapId === id) set({ mapName: name });
      await get().refreshIndex();
    },

    deleteMap: async (id) => {
      await repo.deleteMap(id);
      if (get().mapId === id) {
        set({
          mapId: null,
          mapName: '',
          topic: '',
          nodes: [],
          edges: [],
          meta: {},
          events: [],
          undoStack: [],
          redoStack: [],
          selectedNodeId: null,
        });
        const index = await repo.listMaps();
        if (index[0]) await get().switchMap(index[0].id);
      }
      await get().refreshIndex();
    },

    applyPatch: (ops, origin) => {
      const s = get();
      if (!s.mapId || ops.length === 0) return { applied: [], errors: [] };

      const result = applyOps(s.nodes, s.edges, ops);
      const beforeIds = new Set(s.nodes.map((n) => n.id));
      const addedIds = result.nodes.filter((n) => !beforeIds.has(n.id)).map((n) => n.id);

      // nós que entraram em aprendizado/dominado ganham card FSRS
      const now = Date.now();
      const nodes = positionNewNodes(
        result.nodes.map((n) => {
          const had = s.nodes.find((p) => p.id === n.id);
          const becameReviewable =
            (n.status === 'learning' || n.status === 'mastered') && had?.status !== n.status && !n.fsrs;
          return becameReviewable ? { ...n, fsrs: ensureCard(n, now) } : n;
        }),
        result.edges,
      );

      const isHistory = origin === 'undo' || origin === 'redo';
      set({
        nodes,
        edges: result.edges,
        lastAddedIds: addedIds,
        ...(isHistory
          ? {}
          : {
              undoStack: [...s.undoStack, { forward: result.applied, inverse: result.inverse }].slice(
                -UNDO_STACK_LIMIT,
              ),
              redoStack: [],
            }),
        // seleção de nó removido é limpa
        ...(s.selectedNodeId && !nodes.some((n) => n.id === s.selectedNodeId)
          ? { selectedNodeId: null }
          : {}),
      });

      if (!isHistory) logEvents(result.events);
      persist();
      return { applied: result.applied, errors: result.errors };
    },

    logEvent: (type, payload) => {
      logEvents([{ type, payload }]);
    },

    undo: () => {
      const s = get();
      const batch = s.undoStack[s.undoStack.length - 1];
      if (!batch) return;
      set({ undoStack: s.undoStack.slice(0, -1) });
      get().applyPatch(batch.inverse, 'undo');
      set((cur) => ({ redoStack: [...cur.redoStack, batch] }));
    },

    redo: () => {
      const s = get();
      const batch = s.redoStack[s.redoStack.length - 1];
      if (!batch) return;
      set({ redoStack: s.redoStack.slice(0, -1) });
      get().applyPatch(batch.forward, 'redo');
      set((cur) => ({ undoStack: [...cur.undoStack, batch].slice(-UNDO_STACK_LIMIT) }));
    },

    setNodePosition: (id, position) => {
      set((s) => ({ nodes: s.nodes.map((n) => (n.id === id ? { ...n, position } : n)) }));
      persist();
    },

    relayoutAll: () => {
      const s = get();
      const layout = layoutGraph(s.nodes, s.edges);
      set({
        animatingLayout: true,
        nodes: s.nodes.map((n) => ({ ...n, position: layout.get(n.id) ?? n.position })),
      });
      persist();
      setTimeout(() => set({ animatingLayout: false }), 500);
    },

    acceptSuggestion: (nodeId) => {
      get().applyPatch([{ op: 'set_status', id: nodeId, status: 'new' }], 'user');
    },

    dismissSuggestion: (nodeId) => {
      get().applyPatch([{ op: 'delete_node', id: nodeId }], 'user');
    },

    applyReview: (nodeId, outcome, rating) => {
      const s = get();
      const node = s.nodes.find((n) => n.id === nodeId);
      if (!node) return;
      set({
        nodes: s.nodes.map((n) => (n.id === nodeId ? { ...n, ...outcome } : n)),
      });
      logEvents([
        {
          type: 'review.completed',
          payload: { nodeId, label: node.label, rating, nextDue: outcome.fsrs?.due },
        },
      ]);
      persist();
    },

    selectNode: (id) => {
      set({ selectedNodeId: id, ...(id ? { panelTab: 'node' as PanelTab } : {}) });
    },

    setPanelTab: (tab) => set({ panelTab: tab }),
  };
});
