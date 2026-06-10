import { Play } from 'lucide-react';
import { useState } from 'react';
import { generateQuiz } from '../../ai/quiz';
import { rateNode, selectDueNodes, type ReviewRating } from '../../core/fsrs';
import type { QuizItem } from '../../core/types';
import { useMapStore } from '../../store/useMapStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { QuizCard } from './QuizCard';

interface Session {
  queue: string[];
  index: number;
  quiz: QuizItem | null;
  loading: boolean;
  done: number;
}

export function ReviewTab() {
  const nodes = useMapStore((s) => s.nodes);
  const edges = useMapStore((s) => s.edges);
  const applyReview = useMapStore((s) => s.applyReview);
  const apiKey = useSettingsStore((s) => s.apiKey);
  const modelId = useSettingsStore((s) => s.modelId);

  const [session, setSession] = useState<Session | null>(null);
  const due = selectDueNodes(nodes, Date.now());

  const loadQuiz = async (nodeId: string, base: Session) => {
    const node = nodes.find((n) => n.id === nodeId);
    if (!node) return;
    const neighborLabels = edges
      .filter((e) => e.source === node.id || e.target === node.id)
      .map((e) => {
        const otherId = e.source === node.id ? e.target : e.source;
        return nodes.find((n) => n.id === otherId)?.label ?? '';
      })
      .filter(Boolean);
    const quiz = await generateQuiz(node, neighborLabels, apiKey, modelId);
    setSession({ ...base, quiz, loading: false });
  };

  const start = () => {
    if (due.length === 0) return;
    const base: Session = { queue: due.map((n) => n.id), index: 0, quiz: null, loading: true, done: 0 };
    setSession(base);
    void loadQuiz(base.queue[0], base);
  };

  const rate = (rating: ReviewRating) => {
    if (!session) return;
    const nodeId = session.queue[session.index];
    const node = nodes.find((n) => n.id === nodeId);
    if (node) {
      applyReview(nodeId, rateNode(node, rating, Date.now()), rating);
    }
    const nextIndex = session.index + 1;
    if (nextIndex >= session.queue.length) {
      setSession({ ...session, index: nextIndex, quiz: null, loading: false, done: session.done + 1 });
    } else {
      const base: Session = { ...session, index: nextIndex, quiz: null, loading: true, done: session.done + 1 };
      setSession(base);
      void loadQuiz(base.queue[nextIndex], base);
    }
  };

  // Sessão concluída
  if (session && session.index >= session.queue.length) {
    return (
      <div className="p-4 text-center">
        <p className="text-2xl">🎉</p>
        <p className="mt-2 text-sm font-medium text-primary">
          {session.done} {session.done === 1 ? 'conceito revisado' : 'conceitos revisados'}!
        </p>
        <p className="mt-1 text-xs text-secondary">O FSRS reagendou cada um para o momento ideal.</p>
        <button
          className="mt-3 rounded bg-surface-hover px-3 py-1.5 text-xs text-primary"
          onClick={() => setSession(null)}
        >
          Voltar
        </button>
      </div>
    );
  }

  // Sessão em andamento
  if (session) {
    const node = nodes.find((n) => n.id === session.queue[session.index]);
    return (
      <div className="flex h-full flex-col p-3">
        <div className="mb-2 flex items-center justify-between text-xs text-secondary">
          <span>
            Revisão {session.index + 1} de {session.queue.length}
          </span>
          <button className="hover:text-primary" onClick={() => setSession(null)}>
            Encerrar
          </button>
        </div>
        <p className="mb-2 text-sm font-semibold text-primary">{node?.label}</p>
        {session.loading || !session.quiz ? (
          <div className="flex items-center gap-2 text-sm text-secondary">
            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-accent" />
            Gerando pergunta…
          </div>
        ) : (
          <QuizCard quiz={session.quiz} onRate={rate} />
        )}
      </div>
    );
  }

  // Lista de vencidos
  return (
    <div className="flex h-full flex-col p-3">
      {due.length === 0 ? (
        <div className="mt-8 text-center text-sm text-secondary">
          <p className="text-2xl">🎉</p>
          <p className="mt-2">Nada para revisar agora.</p>
          <p className="mt-1 text-xs">
            Nós marcados como <em>aprendendo</em> ou <em>dominado</em> entram no ciclo de revisão
            espaçada (FSRS).
          </p>
        </div>
      ) : (
        <>
          <button
            className="mb-3 flex items-center justify-center gap-1.5 rounded-lg bg-accent px-3 py-2 text-sm font-medium text-white hover:bg-accent-hover"
            onClick={start}
          >
            <Play size={14} /> Iniciar revisão ({due.length})
          </button>
          <ul className="min-h-0 flex-1 space-y-1.5 overflow-y-auto">
            {due.map((n) => (
              <li
                key={n.id}
                className="flex items-center justify-between rounded border border-border bg-surface px-2.5 py-1.5 text-sm"
              >
                <span className="truncate text-primary">{n.label}</span>
                <span className="ml-2 shrink-0 text-[11px] text-secondary">
                  vence {new Date(n.fsrs!.due).toLocaleDateString('pt-BR')}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
