import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from './db';
import {
  appendEvent,
  createMap,
  deleteMap,
  exportMapBundle,
  importMapBundle,
  listMaps,
  loadEvents,
  loadMap,
  loadMessages,
  putMessage,
  renameMap,
  saveProject,
} from './repo';

beforeEach(async () => {
  await db.delete();
  await db.open();
});

describe('repo', () => {
  it('cria, lista, renomeia e apaga mapas (com eventos/mensagens em cascata)', async () => {
    const a = await createMap('Fotossíntese', 'fotossíntese');
    const b = await createMap('História', 'revolução francesa');
    await putMessage({
      id: 'msg1',
      mapId: a.id,
      scope: 'map',
      ts: Date.now(),
      role: 'user',
      content: 'oi',
      status: 'done',
    });

    let maps = await listMaps();
    expect(maps.map((m) => m.name)).toContain('Fotossíntese');
    expect(maps).toHaveLength(2);

    await renameMap(a.id, 'Foto 2');
    expect((await loadMap(a.id))!.name).toBe('Foto 2');

    await deleteMap(a.id);
    maps = await listMaps();
    expect(maps).toHaveLength(1);
    expect(maps[0].id).toBe(b.id);
    expect(await loadEvents(a.id)).toHaveLength(0);
    expect(await loadMessages(a.id)).toHaveLength(0);
  });

  it('persiste grafo no projeto e eventos em ordem', async () => {
    const map = await createMap('Teste', 'teste');
    await saveProject({
      ...map,
      nodes: [
        {
          id: 'n-a',
          label: 'A',
          summary: '',
          detail: '',
          mastery: 0,
          status: 'new',
          sources: [],
          createdAt: Date.now(),
        },
      ],
    });
    await appendEvent(map.id, 'node.created', { nodeId: 'n-a', label: 'A' });
    await appendEvent(map.id, 'node.mastered', { nodeId: 'n-a', label: 'A' });

    const loaded = (await loadMap(map.id))!;
    expect(loaded.nodes).toHaveLength(1);
    const events = await loadEvents(map.id);
    expect(events.map((e) => e.type)).toEqual(['map.created', 'node.created', 'node.mastered']);
  });

  it('export/import ida-e-volta; colisão de id gera mapa novo', async () => {
    const map = await createMap('Original', 'tema');
    await appendEvent(map.id, 'node.created', { label: 'X' });
    await putMessage({
      id: 'm1',
      mapId: map.id,
      scope: 'map',
      ts: Date.now(),
      role: 'assistant',
      content: 'resposta',
      status: 'done',
    });

    const bundle = (await exportMapBundle(map.id))!;
    expect(bundle.format).toBe('mapa-vivo-export');
    expect(bundle.events.length).toBeGreaterThan(0);

    // importa com colisão (mesmo id ainda existe)
    const imported = await importMapBundle(JSON.parse(JSON.stringify(bundle)));
    expect(imported.id).not.toBe(map.id);
    expect(imported.name).toBe('Original (importado)');
    expect(await loadEvents(imported.id)).toHaveLength(bundle.events.length);
    expect(await loadMessages(imported.id)).toHaveLength(1);

    // importa sem colisão (depois de apagar o original)
    await deleteMap(map.id);
    await deleteMap(imported.id);
    const fresh = await importMapBundle(bundle);
    expect(fresh.id).toBe(map.id);
    expect(fresh.name).toBe('Original');
  });

  it('rejeita bundle inválido', async () => {
    await expect(importMapBundle({ foo: 'bar' })).rejects.toThrow('Arquivo inválido');
  });
});
