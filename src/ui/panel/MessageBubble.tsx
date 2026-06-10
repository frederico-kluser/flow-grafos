import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { ChatMessage } from '../../core/types';
import { ProposalCard } from './ProposalCard';

export function MessageBubble({ message }: { message: ChatMessage }) {
  if (message.role === 'user') {
    return (
      <div className="ml-8 rounded-lg bg-accent/15 px-3 py-2 text-sm text-primary">
        {message.content}
      </div>
    );
  }

  const isStreaming = message.status === 'streaming';
  const isError = message.status === 'error';

  return (
    <div className={`mr-2 rounded-lg bg-surface px-3 py-2 ${isError ? 'border border-red-400/60' : ''}`}>
      {message.content ? (
        <div className="markdown-body">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
        </div>
      ) : (
        isStreaming && (
          <div className="flex items-center gap-2 text-sm text-secondary">
            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-accent" />
            Pesquisando e pensando…
          </div>
        )
      )}
      {isStreaming && message.content && (
        <span className="ml-0.5 inline-block h-3.5 w-[2px] animate-pulse bg-accent align-middle" />
      )}

      {(message.opsApplied ?? 0) > 0 && (
        <div className="mt-1.5 inline-block rounded bg-status-mastered/15 px-1.5 py-0.5 text-[11px] font-medium text-status-mastered">
          patch aplicado: +{message.opsApplied} operações
        </div>
      )}
      {(message.opsSkipped ?? 0) > 0 && (
        <div className="mt-1.5 ml-1 inline-block rounded bg-surface-hover px-1.5 py-0.5 text-[11px] text-secondary">
          {message.opsSkipped} operações ignoradas
        </div>
      )}

      {message.proposal && <ProposalCard messageId={message.id} proposal={message.proposal} />}

      {message.citations && message.citations.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1 border-t border-border pt-1.5">
          {message.citations.map((c, i) => (
            <a
              key={c.url}
              href={c.url}
              target="_blank"
              rel="noreferrer"
              title={c.title}
              className="max-w-[180px] truncate rounded bg-surface-hover px-1.5 py-0.5 text-[11px] text-secondary hover:text-accent"
            >
              [{i + 1}] {c.title}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
