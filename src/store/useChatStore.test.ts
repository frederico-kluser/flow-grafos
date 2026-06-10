import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../db/db';
import { useChatStore } from './useChatStore';
import { useMapStore } from './useMapStore';
import { useSettingsStore } from './useSettingsStore';

function sseResponse(tutorJson: unknown): Response {
  const full = JSON.stringify(tutorJson);
  const encoder = new TextEncoder();
  // divide o JSON em pedaços para simular streaming real
  const chunks: string[] = [];
  for (let i = 0; i < full.length; i += 20) {
    chunks.push(full.slice(i, i + 20));
  }
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(': OPENROUTER PROCESSING\n\n'));
      for (const piece of chunks) {
        const event = { choices: [{ delta: { content: piece } }] };
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      }
      const citation = {
        choices: [
          {
            delta: {
              annotations: [
                { type: 'url_citation', url_citation: { title: 'Wikipédia', url: 'https://pt.wikipedia.org/x' } },
              ],
            },
          },
        ],
      };
      controller.enqueue(encoder.encode(`data: ${JSON.stringify(citation)}\n\n`));
      controller.enqueue(encoder.encode('data: [DONE]\n\n'));
      controller.close();
    },
  });
  return new Response(stream, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
}

describe('useChatStore.sendMessage (loop central)', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
    useSettingsStore.setState({ apiKey: 'sk-or-test', modelId: 'deepseek/deepseek-v4-pro', searchMode: 'auto' });
    useChatStore.setState({ messages: [], scopeNodeId: null, streamingMessageId: null });
    const mapId = await useMapStore.getState().createMap('Fotossíntese', 'fotossíntese');
    await useChatStore.getState().loadForMap(mapId);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('streama a resposta, aplica patch aditivo e enfileira proposta destrutiva', async () => {
    const tutorResponse = {
      message: 'Vamos começar! Criei os primeiros conceitos do mapa.',
      operations: [
        { op: 'add_node', id: 'n-foto', label: 'Fotossíntese', summary: 'Conversão de luz em energia' },
        { op: 'add_node', id: 'n-clara', label: 'Fase Clara', summary: 'Nos tilacoides', parentId: 'n-foto' },
        { op: 'suggest_node', label: 'Fotorrespiração', summary: '', parentId: 'n-foto', reason: 'lacuna comum' },
        { op: 'rename_node', id: 'n-foto', label: 'Fotossíntese (processo)' },
      ],
    };
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(sseResponse(tutorResponse));

    await useChatStore.getState().sendMessage('Quero aprender fotossíntese do zero');

    // request correto: streaming + schema + busca web
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/chat/completions');
    const body = JSON.parse(init.body as string);
    expect(body.model).toBe('deepseek/deepseek-v4-pro');
    expect(body.stream).toBe(true);
    expect(body.response_format.json_schema.name).toBe('tutor_response');
    expect(body.tools[0].type).toBe('openrouter:web_search');
    expect(body.messages[0].role).toBe('system');
    expect(body.messages.at(-1)).toEqual({ role: 'user', content: 'Quero aprender fotossíntese do zero' });

    // mapa cresceu com as ops aditivas (3 nós), destrutiva NÃO aplicada
    const map = useMapStore.getState();
    expect(map.nodes).toHaveLength(3);
    expect(map.nodes.find((n) => n.id === 'n-foto')!.label).toBe('Fotossíntese'); // rename pendente
    expect(map.nodes.find((n) => n.status === 'suggested')).toBeDefined();
    expect(map.edges).toHaveLength(2);

    // mensagem final com citação, contagem de patch e proposta pendente
    const chat = useChatStore.getState();
    const assistant = chat.messages.find((m) => m.role === 'assistant')!;
    expect(assistant.status).toBe('done');
    expect(assistant.content).toContain('Vamos começar');
    expect(assistant.opsApplied).toBe(3); // 2 add_node + 1 suggest_node (arestas implícitas não contam à parte)
    expect(assistant.citations).toHaveLength(1);
    expect(assistant.proposal?.status).toBe('pending');
    expect(assistant.proposal?.ops).toHaveLength(1);

    // trajetória registrada
    await vi.waitFor(() => {
      const types = useMapStore.getState().events.map((e) => e.type);
      expect(types).toContain('chat.user');
      expect(types).toContain('chat.assistant');
      expect(types).toContain('node.suggested');
    });

    // aprovar a proposta aplica o rename (e vira undo-ável)
    chat.approveProposal(assistant.id);
    expect(useMapStore.getState().nodes.find((n) => n.id === 'n-foto')!.label).toBe(
      'Fotossíntese (processo)',
    );
    useMapStore.getState().undo();
    expect(useMapStore.getState().nodes.find((n) => n.id === 'n-foto')!.label).toBe('Fotossíntese');
  });

  it('erro 401 finaliza a mensagem com erro e abre as configurações', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ error: { message: 'Invalid key' } }), { status: 401 }),
    );
    useSettingsStore.setState({ settingsOpen: false });

    await useChatStore.getState().sendMessage('oi');

    const assistant = useChatStore.getState().messages.find((m) => m.role === 'assistant')!;
    expect(assistant.status).toBe('error');
    expect(assistant.content).toContain('Chave da OpenRouter inválida');
    expect(useSettingsStore.getState().settingsOpen).toBe(true);
  });

  it('JSON inválido cai no fallback: texto cru vira mensagem sem patch', async () => {
    const badStream = new Response(
      new ReadableStream<Uint8Array>({
        start(controller) {
          const enc = new TextEncoder();
          controller.enqueue(
            enc.encode(`data: ${JSON.stringify({ choices: [{ delta: { content: 'resposta solta sem json' } }] })}\n\n`),
          );
          controller.enqueue(enc.encode('data: [DONE]\n\n'));
          controller.close();
        },
      }),
      { status: 200 },
    );
    // primeira chamada: stream ruim; segunda (healing): também falha
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(badStream)
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: { message: 'boom' } }), { status: 500 }));

    await useChatStore.getState().sendMessage('oi');

    const assistant = useChatStore.getState().messages.find((m) => m.role === 'assistant')!;
    expect(assistant.status).toBe('done');
    expect(assistant.content).toBe('resposta solta sem json');
    expect(useMapStore.getState().nodes).toHaveLength(0);
  });
});
