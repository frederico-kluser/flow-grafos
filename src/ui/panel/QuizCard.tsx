import { Eye, Lightbulb } from 'lucide-react';
import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { RATING_LABEL, type ReviewRating } from '../../core/fsrs';
import type { QuizItem } from '../../core/types';

const RATING_STYLE: Record<ReviewRating, string> = {
  again: 'bg-red-500/85 hover:bg-red-500',
  hard: 'bg-status-learning/85 hover:bg-status-learning',
  good: 'bg-status-new/85 hover:bg-status-new',
  easy: 'bg-status-mastered/85 hover:bg-status-mastered',
};

export function QuizCard({
  quiz,
  onRate,
}: {
  quiz: QuizItem;
  onRate: (rating: ReviewRating) => void;
}) {
  const [revealed, setRevealed] = useState(false);
  const [showHint, setShowHint] = useState(false);

  return (
    <div className="rounded-lg border border-border bg-surface p-3">
      <div className="markdown-body text-sm">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{quiz.question}</ReactMarkdown>
      </div>

      {quiz.hint && !revealed && (
        <button
          className="mt-2 flex items-center gap-1 text-xs text-secondary hover:text-accent"
          onClick={() => setShowHint(!showHint)}
        >
          <Lightbulb size={12} /> {showHint ? quiz.hint : 'Mostrar dica'}
        </button>
      )}

      {revealed ? (
        <>
          <div className="markdown-body mt-3 rounded border-l-2 border-accent bg-surface-hover p-2 text-sm">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{quiz.idealAnswer}</ReactMarkdown>
          </div>
          <p className="mt-2 text-xs text-secondary">Como você se saiu?</p>
          <div className="mt-1.5 grid grid-cols-4 gap-1.5">
            {(Object.keys(RATING_LABEL) as ReviewRating[]).map((rating) => (
              <button
                key={rating}
                className={`rounded px-1 py-1.5 text-xs font-medium text-white ${RATING_STYLE[rating]}`}
                onClick={() => onRate(rating)}
              >
                {RATING_LABEL[rating]}
              </button>
            ))}
          </div>
        </>
      ) : (
        <button
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded bg-accent px-2 py-1.5 text-sm font-medium text-white hover:bg-accent-hover"
          onClick={() => setRevealed(true)}
        >
          <Eye size={14} /> Mostrar resposta
        </button>
      )}
    </div>
  );
}
