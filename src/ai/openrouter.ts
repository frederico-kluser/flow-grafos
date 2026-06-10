import { OPENROUTER_BASE_URL, type SearchMode } from '../core/constants';
import type { Source } from '../core/types';

export interface ChatTurn {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export class OpenRouterError extends Error {
  constructor(
    message: string,
    public readonly status: number | null,
    public readonly kind: 'auth' | 'credits' | 'rate' | 'network' | 'server' | 'abort' | 'parse',
  ) {
    super(message);
  }
}

export function mapOpenRouterError(status: number | null, detail?: string): OpenRouterError {
  switch (status) {
    case 401:
      return new OpenRouterError('Chave da OpenRouter inválida ou ausente.', status, 'auth');
    case 402:
      return new OpenRouterError(
        'Créditos insuficientes na OpenRouter. Adicione créditos em openrouter.ai.',
        status,
        'credits',
      );
    case 429:
      return new OpenRouterError('Limite de requisições atingido. Aguarde um pouco e tente de novo.', status, 'rate');
    default:
      if (status && status >= 500) {
        return new OpenRouterError('OpenRouter instável no momento. Tente novamente.', status, 'server');
      }
      return new OpenRouterError(detail ?? 'Falha na conexão com a OpenRouter.', status, 'network');
  }
}

function buildHeaders(apiKey: string): HeadersInit {
  return {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
    'HTTP-Referer': 'https://github.com/frederico-kluser/flow-grafos',
    'X-Title': 'Mapa Vivo',
  };
}

function buildSearchTool(): Record<string, unknown> {
  return {
    type: 'openrouter:web_search',
    parameters: { max_results: 5, max_total_results: 15 },
  };
}

interface StreamChatOptions {
  apiKey: string;
  model: string;
  messages: ChatTurn[];
  searchMode: SearchMode;
  responseFormat: Record<string, unknown>;
  signal?: AbortSignal;
  /** Chamado a cada delta com o buffer acumulado até aqui. */
  onRaw?: (accumulated: string) => void;
  onCitations?: (citations: Source[]) => void;
}

export interface StreamChatResult {
  raw: string;
  citations: Source[];
}

interface SseDelta {
  choices?: {
    delta?: {
      content?: string | null;
      annotations?: { type?: string; url_citation?: { title?: string; url?: string; content?: string } }[];
    };
    message?: { annotations?: { type?: string; url_citation?: { title?: string; url?: string; content?: string } }[] };
  }[];
  error?: { message?: string; code?: number };
}

function collectCitations(
  annotations: { type?: string; url_citation?: { title?: string; url?: string; content?: string } }[] | undefined,
  into: Map<string, Source>,
): boolean {
  if (!annotations) return false;
  let added = false;
  for (const a of annotations) {
    if (a.type === 'url_citation' && a.url_citation?.url && !into.has(a.url_citation.url)) {
      into.set(a.url_citation.url, {
        title: a.url_citation.title || a.url_citation.url,
        url: a.url_citation.url,
      });
      added = true;
    }
  }
  return added;
}

/**
 * Chamada streaming (SSE) ao chat completions do OpenRouter.
 * Acumula `delta.content` e coleta anotações url_citation (busca web).
 */
export async function streamChat(opts: StreamChatOptions): Promise<StreamChatResult> {
  const body: Record<string, unknown> = {
    model: opts.model,
    messages: opts.messages,
    stream: true,
    response_format: opts.responseFormat,
  };
  if (opts.searchMode !== 'off') {
    body.tools = [buildSearchTool()];
  }

  let res: Response;
  try {
    res = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: buildHeaders(opts.apiKey),
      body: JSON.stringify(body),
      signal: opts.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new OpenRouterError('Geração cancelada.', null, 'abort');
    }
    throw mapOpenRouterError(null);
  }

  if (!res.ok || !res.body) {
    let detail: string | undefined;
    try {
      const errBody = (await res.json()) as { error?: { message?: string } };
      detail = errBody.error?.message;
    } catch {
      /* corpo não-JSON */
    }
    throw mapOpenRouterError(res.status, detail);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  const citations = new Map<string, Source>();
  let raw = '';
  let remainder = '';

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      remainder += decoder.decode(value, { stream: true });
      const lines = remainder.split('\n');
      remainder = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue; // comentários/keep-alive
        const payload = trimmed.slice(5).trim();
        if (payload === '[DONE]') continue;

        let chunk: SseDelta;
        try {
          chunk = JSON.parse(payload) as SseDelta;
        } catch {
          continue; // linha parcial/ruído
        }
        if (chunk.error) {
          throw new OpenRouterError(
            chunk.error.message ?? 'Erro retornado pelo modelo.',
            chunk.error.code ?? null,
            'server',
          );
        }
        const choice = chunk.choices?.[0];
        if (!choice) continue;
        if (choice.delta?.content) {
          raw += choice.delta.content;
          opts.onRaw?.(raw);
        }
        const addedDelta = collectCitations(choice.delta?.annotations, citations);
        const addedFinal = collectCitations(choice.message?.annotations, citations);
        if (addedDelta || addedFinal) {
          opts.onCitations?.([...citations.values()]);
        }
      }
    }
  } catch (err) {
    if (err instanceof OpenRouterError) throw err;
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new OpenRouterError('Geração cancelada.', null, 'abort');
    }
    throw mapOpenRouterError(null);
  }

  return { raw, citations: [...citations.values()] };
}

interface CompleteJsonOptions {
  apiKey: string;
  model: string;
  messages: ChatTurn[];
  responseFormat: Record<string, unknown>;
  searchMode?: SearchMode;
  /** Liga o plugin de response healing (conserta JSON malformado; só não-streaming). */
  heal?: boolean;
  signal?: AbortSignal;
}

export interface CompleteJsonResult {
  content: string;
  citations: Source[];
}

/** Chamada não-streaming — usada no retry com healing e na geração de quiz. */
export async function completeJson(opts: CompleteJsonOptions): Promise<CompleteJsonResult> {
  const body: Record<string, unknown> = {
    model: opts.model,
    messages: opts.messages,
    stream: false,
    response_format: opts.responseFormat,
  };
  if (opts.searchMode && opts.searchMode !== 'off') {
    body.tools = [buildSearchTool()];
  }
  if (opts.heal) {
    body.plugins = [{ id: 'response-healing' }];
  }

  let res: Response;
  try {
    res = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: buildHeaders(opts.apiKey),
      body: JSON.stringify(body),
      signal: opts.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new OpenRouterError('Geração cancelada.', null, 'abort');
    }
    throw mapOpenRouterError(null);
  }

  const data = (await res.json().catch(() => null)) as
    | {
        error?: { message?: string };
        choices?: {
          message?: {
            content?: string;
            annotations?: { type?: string; url_citation?: { title?: string; url?: string } }[];
          };
        }[];
      }
    | null;

  if (!res.ok) {
    throw mapOpenRouterError(res.status, data?.error?.message);
  }
  const message = data?.choices?.[0]?.message;
  if (!message?.content) {
    throw new OpenRouterError('Resposta vazia do modelo.', null, 'parse');
  }
  const citations = new Map<string, Source>();
  collectCitations(message.annotations, citations);
  return { content: message.content, citations: [...citations.values()] };
}

/** Ping barato para o botão "Testar conexão" das configurações. */
export async function testConnection(apiKey: string, model: string): Promise<void> {
  const body = {
    model,
    messages: [{ role: 'user', content: 'ping' }],
    max_tokens: 1,
  };
  let res: Response;
  try {
    res = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: buildHeaders(apiKey),
      body: JSON.stringify(body),
    });
  } catch {
    throw mapOpenRouterError(null);
  }
  if (!res.ok) {
    let detail: string | undefined;
    try {
      const errBody = (await res.json()) as { error?: { message?: string } };
      detail = errBody.error?.message;
    } catch {
      /* corpo não-JSON */
    }
    throw mapOpenRouterError(res.status, detail);
  }
}
