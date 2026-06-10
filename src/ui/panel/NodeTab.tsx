import { Check, ExternalLink, GraduationCap, MessageCircle, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { generateQuiz } from '../../ai/quiz';
import { nextDue, rateNode, type ReviewRating } from '../../core/fsrs';
import type { ConceptNode, QuizItem } from '../../core/types';
import { useChatStore } from '../../store/useChatStore';
import { useMapStore } from '../../store/useMapStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { QuizCard } from './QuizCard';

const STATUS_INFO: Record<ConceptNode['status'], { label: string; cls: string }> = {
  new: { label: 'Novo', cls: 'bg-status-new/15 text-status-new' },
  learning: { label: 'Aprendendo', cls: 'bg-status-learning/15 text-status-learning' },
  mastered: { label: 'Dominado', cls: 'bg-status-mastered/15 text-status-mastered' },
  suggested: { label: 'Sugerido', cls: 'bg-status-suggested/15 text-status-suggested' },
};

const NEXT_STATUS: Record<'new' | 'learning' | 'mastered', 'new' | 'learning' | 'mastered'> = {
  new: 'learning',
  learning: 'mastered',
  mastered: 'new',
};

export function NodeTab() {
  const selectedNodeId = useMapStore((s) => s.selectedNodeId);
  const nodes = useMapStore((s) => s.nodes);
  const edges = useMapStore((s) => s.edges);
  const applyPatch = useMapStore((s) => s.applyPatch);
  const applyReview = useMapStore((s) => s.applyReview);
  const acceptSuggestion = useMapStore((s) => s.acceptSuggestion);
  const dismissSuggestion = useMapStore((s) => s.dismissSuggestion);
  const setPanelTab = useMapStore((s) => s.setPanelTab);
  const setScope = useChatStore((s) => s.setScope);
  const apiKey = useSettingsStore((s) => s.apiKey);
  const modelId = useSettingsStore((s) => s.modelId);

  const [quiz, setQuiz] = useState<QuizItem | null>(null);
  const [quizLoading, setQuizLoading] = useState(false);

  const node = nodes.find((n) => n.id === selectedNodeId);
  if (!node) {
    return (
      <div className="p-4 text-center text-sm text-secondary">
        Clique em um nó do mapa para ver os detalhes.
      </div>
    );
  }

  const status = STATUS_INFO[node.status];
  const due = nextDue(node);

  const openNodeChat = () => {
    setScope(node.id);
    setPanelTab('chat');
  };

  const startQuiz = async () => {
    setQuizLoading(true);
    const neighborLabels = edges
      .filter((e) => e.source === node.id || e.target === node.id)
      .map((e) => {
        const otherId = e.source === node.id ? e.target : e.source;
        return nodes.find((n) => n.id === otherId)?.label ?? '';
      })
      .filter(Boolean);
    const q = await generateQuiz(node, neighborLabels, apiKey, modelId);
    setQuiz(q);
    setQuizLoading(false);
  };

  const handleRate = (rating: ReviewRating) => {
    applyReview(node.id, rateNode(node, rating, Date.now()), rating);
    setQuiz(null);
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto p-3">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-base font-semibold leading-tight text-primary">{node.label}</h2>
        {node.status !== 'suggested' ? (
          <button
            className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${status.cls}`}
            title="Clique para alternar o status"
            onClick={() =>
              applyPatch(
                [{ op: 'set_status', id: node.id, status: NEXT_STATUS[node.status as 'new' | 'learning' | 'mastered'] }],
                'user',
              )
            }
          >
            {status.label}
          </button>
        ) : (
          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${status.cls}`}>
            {status.label}
          </span>
        )}
      </div>

      {node.summary && <p className="mt-1 text-sm text-secondary">{node.summary}</p>}

      {node.status === 'suggested' ? (
        <div className="mt-3 rounded-lg border border-status-suggested/40 bg-status-suggested/10 p-2.5 text-sm">
          <p className="text-primary">{node.suggestReason || 'A IA sugeriu estudar este conceito.'}</p>
          <div className="mt-2 flex gap-2">
            <button
              className="flex items-center gap-1 rounded bg-status-suggested px-2.5 py-1 text-xs font-medium text-white"
              onClick={() => acceptSuggestion(node.id)}
            >
              <Check size={13} /> Aceitar e estudar
            </button>
            <button
              className="flex items-center gap-1 rounded bg-surface-hover px-2.5 py-1 text-xs text-secondary hover:text-primary"
              onClick={() => dismissSuggestion(node.id)}
            >
              <X size={13} /> Dispensar
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-3">
            <div className="mb-1 flex justify-between text-[11px] text-secondary">
              <span>Domínio</span>
              <span>{Math.round(node.mastery * 100)}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-hover">
              <div
                className="h-full rounded-full bg-status-mastered"
                style={{ width: `${Math.round(node.mastery * 100)}%` }}
              />
            </div>
            {due && (
              <p className="mt-1 text-[11px] text-secondary">
                Próxima revisão: {due.toLocaleDateString('pt-BR')}
              </p>
            )}
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            <button
              className="flex items-center gap-1 rounded bg-accent px-2.5 py-1.5 text-xs font-medium text-white hover:bg-accent-hover"
              onClick={openNodeChat}
            >
              <MessageCircle size={13} /> Conversar sobre este nó
            </button>
            <button
              className="flex items-center gap-1 rounded bg-surface-hover px-2.5 py-1.5 text-xs text-primary hover:bg-border"
              disabled={quizLoading}
              onClick={() => void startQuiz()}
            >
              <Sparkles size={13} /> {quizLoading ? 'Gerando…' : 'Gerar quiz'}
            </button>
            {node.status !== 'mastered' && (
              <button
                className="flex items-center gap-1 rounded bg-surface-hover px-2.5 py-1.5 text-xs text-primary hover:bg-border"
                onClick={() => applyPatch([{ op: 'set_status', id: node.id, status: 'mastered' }], 'user')}
              >
                <GraduationCap size={13} /> Marcar como dominado
              </button>
            )}
          </div>

          {quiz && (
            <div className="mt-3">
              <QuizCard quiz={quiz} onRate={handleRate} />
            </div>
          )}

          {node.detail ? (
            <div className="markdown-body mt-4 border-t border-border pt-3">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{node.detail}</ReactMarkdown>
            </div>
          ) : (
            <p className="mt-4 border-t border-border pt-3 text-sm text-secondary">
              Sem conteúdo detalhado ainda — peça ao tutor para aprofundar este conceito.
            </p>
          )}

          {node.sources.length > 0 && (
            <div className="mt-4 border-t border-border pt-3">
              <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-secondary">
                Fontes
              </h3>
              <ul className="space-y-1">
                {node.sources.map((s) => (
                  <li key={s.url}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 text-xs text-accent hover:underline"
                    >
                      <ExternalLink size={11} className="shrink-0" />
                      <span className="truncate">{s.title}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}
