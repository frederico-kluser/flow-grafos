import Dexie, { type Table } from 'dexie';
import { DB_NAME } from '../core/constants';
import type { ChatMessage, LearningEvent, MapProject } from '../core/types';

/**
 * DB novo e independente — o FlowGraphDB do app legado fica intocado
 * (formato de outro produto; sem migração, por decisão de projeto).
 */
export class MapaVivoDB extends Dexie {
  projects!: Table<MapProject, string>;
  events!: Table<LearningEvent, string>;
  messages!: Table<ChatMessage, string>;

  constructor() {
    super(DB_NAME);
    this.version(1).stores({
      // blob inteiro do mapa (nodes/edges/meta embutidos): salvamento atômico
      projects: 'id, lastModified',
      // trajetória append-only
      events: 'id, mapId, [mapId+ts]',
      // conversas (escopo 'map' ou nodeId — sempre string p/ indexar)
      messages: 'id, mapId, [mapId+ts], [mapId+scope+ts]',
    });
  }
}

export const db = new MapaVivoDB();
