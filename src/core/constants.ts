export const APP_NAME = 'Mapa Vivo';

export const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';
export const DEFAULT_MODEL = 'deepseek/deepseek-v4-pro';

export const DB_NAME = 'MapaVivoDB';

export const LS_KEYS = {
  apiKey: 'mv.openrouter.key',
  model: 'mv.openrouter.model',
  searchMode: 'mv.search.mode',
  theme: 'mv.theme',
  modelsCache: 'mv.models.cache',
  lastMapId: 'mv.last-map-id',
} as const;

export type SearchMode = 'auto' | 'force' | 'off';

/** Layout (dagre) */
export const NODE_WIDTH = 220;
export const NODE_HEIGHT = 76;

/** Undo */
export const UNDO_STACK_LIMIT = 50;

/** Trajetória: nº de eventos recentes enviados crus à IA. */
export const TRAJECTORY_RECENT_EVENTS = 20;
/** Dobra eventos antigos no resumo rolante quando o total não-dobrado passa disso. */
export const TRAJECTORY_FOLD_THRESHOLD = 200;
/** Quantos eventos dobrar por vez. */
export const TRAJECTORY_FOLD_BATCH = 100;
/** Turnos recentes de chat enviados à IA. */
export const CHAT_CONTEXT_TURNS = 12;
