import { LS_KEYS, OPENROUTER_BASE_URL } from '../core/constants';

export interface ModelInfo {
  id: string;
  name: string;
  contextLength: number;
  supportsStructured: boolean;
  supportsTools: boolean;
}

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

interface ModelsCache {
  ts: number;
  models: ModelInfo[];
}

/** Fallback estático para uso offline / falha da API. */
const FALLBACK_MODELS: ModelInfo[] = [
  { id: 'deepseek/deepseek-v4-pro', name: 'DeepSeek V4 Pro', contextLength: 1048576, supportsStructured: true, supportsTools: true },
  { id: 'deepseek/deepseek-v4-flash', name: 'DeepSeek V4 Flash', contextLength: 1048576, supportsStructured: true, supportsTools: true },
  { id: 'anthropic/claude-sonnet-4.6', name: 'Claude Sonnet 4.6', contextLength: 1000000, supportsStructured: true, supportsTools: true },
  { id: 'openai/gpt-5.2', name: 'GPT-5.2', contextLength: 400000, supportsStructured: true, supportsTools: true },
  { id: 'google/gemini-3-flash', name: 'Gemini 3 Flash', contextLength: 1048576, supportsStructured: true, supportsTools: true },
];

export async function fetchModels(force = false): Promise<ModelInfo[]> {
  if (!force) {
    try {
      const cached = JSON.parse(localStorage.getItem(LS_KEYS.modelsCache) ?? 'null') as ModelsCache | null;
      if (cached && Date.now() - cached.ts < CACHE_TTL_MS && cached.models.length > 0) {
        return cached.models;
      }
    } catch {
      /* cache corrompido — refaz */
    }
  }

  try {
    const res = await fetch(`${OPENROUTER_BASE_URL}/models`);
    if (!res.ok) return FALLBACK_MODELS;
    const data = (await res.json()) as {
      data?: {
        id: string;
        name?: string;
        context_length?: number;
        supported_parameters?: string[];
      }[];
    };
    const models = (data.data ?? [])
      .map((m) => ({
        id: m.id,
        name: m.name ?? m.id,
        contextLength: m.context_length ?? 0,
        supportsStructured: m.supported_parameters?.includes('structured_outputs') ?? false,
        supportsTools: m.supported_parameters?.includes('tools') ?? false,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
    if (models.length === 0) return FALLBACK_MODELS;
    try {
      localStorage.setItem(LS_KEYS.modelsCache, JSON.stringify({ ts: Date.now(), models } satisfies ModelsCache));
    } catch {
      /* localStorage cheio/indisponível */
    }
    return models;
  } catch {
    return FALLBACK_MODELS;
  }
}
