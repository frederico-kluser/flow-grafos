import { Send, Square, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useChatStore } from '../../store/useChatStore';
import { useMapStore } from '../../store/useMapStore';
import { MessageBubble } from './MessageBubble';

const QUICK_ACTIONS = [
  { label: 'O que está faltando?', prompt: 'Olhando o mapa e minha trajetória: quais lacunas importantes ainda existem? Sugira os conceitos que faltam (use suggest_node com a razão).' },
  { label: 'Resumir o mapa', prompt: 'Faça um resumo do que já estudei neste mapa, conectando os conceitos, e diga qual seria o melhor próximo passo para mim agora.' },
];

export function ChatTab() {
  const messages = useChatStore((s) => s.messages);
  const scopeNodeId = useChatStore((s) => s.scopeNodeId);
  const streamingMessageId = useChatStore((s) => s.streamingMessageId);
  const sendMessage = useChatStore((s) => s.sendMessage);
  const cancelStream = useChatStore((s) => s.cancelStream);
  const setScope = useChatStore((s) => s.setScope);
  const nodes = useMapStore((s) => s.nodes);
  const topic = useMapStore((s) => s.topic);

  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const isStreaming = streamingMessageId !== null;

  const scope = scopeNodeId ?? 'map';
  const thread = messages.filter((m) => m.scope === scope);
  const scopeNode = scopeNodeId ? nodes.find((n) => n.id === scopeNodeId) : null;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [thread.length, thread[thread.length - 1]?.content]);

  const submit = () => {
    if (!input.trim() || isStreaming) return;
    void sendMessage(input);
    setInput('');
  };

  return (
    <div className="flex h-full flex-col">
      {scopeNode && (
        <div className="flex items-center gap-2 border-b border-border bg-status-new/10 px-3 py-1.5 text-xs">
          <span className="text-secondary">Conversando sobre:</span>
          <span className="font-medium text-primary">{scopeNode.label}</span>
          <button
            className="ml-auto rounded p-0.5 text-secondary hover:text-primary"
            title="Voltar ao mapa todo"
            onClick={() => setScope(null)}
          >
            <X size={13} />
          </button>
        </div>
      )}

      <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        {thread.length === 0 && (
          <div className="mt-8 px-2 text-center text-sm text-secondary">
            {scopeNode ? (
              <>Pergunte qualquer coisa sobre <strong>{scopeNode.label}</strong> — o tutor conhece todo o seu mapa e histórico.</>
            ) : (
              <>
                Diga o que você quer aprender sobre <strong>{topic || 'este assunto'}</strong> e o mapa
                começa a crescer com a conversa.
              </>
            )}
          </div>
        )}
        {thread.map((m) => (
          <MessageBubble key={m.id} message={m} />
        ))}
      </div>

      <div className="border-t border-border p-2.5">
        {thread.length > 0 && !isStreaming && !scopeNode && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {QUICK_ACTIONS.map((qa) => (
              <button
                key={qa.label}
                className="rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] text-secondary hover:border-accent hover:text-accent"
                onClick={() => void sendMessage(qa.prompt)}
              >
                {qa.label}
              </button>
            ))}
          </div>
        )}
        <div className="flex items-end gap-1.5">
          <textarea
            className="max-h-32 min-h-[40px] flex-1 resize-none rounded-lg border border-border bg-surface px-3 py-2 text-sm text-primary outline-none placeholder:text-secondary focus:border-accent"
            placeholder={scopeNode ? `Perguntar sobre ${scopeNode.label}…` : 'O que você quer aprender?'}
            value={input}
            rows={1}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
          />
          {isStreaming ? (
            <button
              className="rounded-lg bg-surface-hover p-2.5 text-secondary hover:text-primary"
              title="Cancelar geração"
              onClick={cancelStream}
            >
              <Square size={16} />
            </button>
          ) : (
            <button
              className="rounded-lg bg-accent p-2.5 text-white hover:bg-accent-hover disabled:opacity-40"
              disabled={!input.trim()}
              title="Enviar"
              onClick={submit}
            >
              <Send size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
