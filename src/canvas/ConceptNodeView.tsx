import { Handle, Position, type NodeProps, type Node } from '@xyflow/react';
import { Check, Link as LinkIcon, X } from 'lucide-react';
import type { ConceptNode } from '../core/types';
import { useMapStore } from '../store/useMapStore';

export type ConceptFlowNode = Node<
  {
    node: ConceptNode;
    dimmed: boolean;
    entryDelay: number;
  },
  'concept'
>;

const STATUS_BORDER: Record<ConceptNode['status'], string> = {
  new: 'border-status-new',
  learning: 'border-status-learning',
  mastered: 'border-status-mastered',
  suggested: 'border-status-suggested border-dashed',
};

const STATUS_BAR: Record<ConceptNode['status'], string> = {
  new: 'bg-status-new',
  learning: 'bg-status-learning',
  mastered: 'bg-status-mastered',
  suggested: 'bg-status-suggested',
};

export function ConceptNodeView({ data, selected }: NodeProps<ConceptFlowNode>) {
  const { node, dimmed, entryDelay } = data;
  const acceptSuggestion = useMapStore((s) => s.acceptSuggestion);
  const dismissSuggestion = useMapStore((s) => s.dismissSuggestion);
  const isGhost = node.status === 'suggested';
  const isFresh = Date.now() - node.createdAt < 5000;

  return (
    <div
      className={[
        'w-[220px] rounded-lg border-2 bg-surface px-3 py-2 shadow-sm transition-shadow',
        STATUS_BORDER[node.status],
        selected ? 'shadow-lg ring-2 ring-accent' : '',
        isGhost ? 'opacity-70' : '',
        dimmed ? 'dimmed' : '',
        isFresh ? 'node-enter' : '',
      ].join(' ')}
      style={isFresh ? { animationDelay: `${entryDelay}ms` } : undefined}
      title={isGhost ? node.suggestReason : undefined}
    >
      <Handle type="target" position={Position.Left} className="!h-2 !w-2 !border-0 !bg-secondary" />
      <Handle type="source" position={Position.Right} className="!h-2 !w-2 !border-0 !bg-secondary" />

      <div className="flex items-start justify-between gap-1">
        <span className="line-clamp-2 text-sm font-semibold leading-tight text-primary">
          {node.label}
        </span>
        {node.sources.length > 0 && (
          <span
            className="flex shrink-0 items-center gap-0.5 text-[10px] text-secondary"
            title={`${node.sources.length} fonte(s)`}
          >
            <LinkIcon size={10} />
            {node.sources.length}
          </span>
        )}
      </div>

      {node.summary && (
        <p className="mt-0.5 line-clamp-2 text-xs leading-snug text-secondary">{node.summary}</p>
      )}

      {isGhost ? (
        <div className="mt-1.5 flex gap-1.5">
          <button
            className="flex flex-1 items-center justify-center gap-1 rounded bg-status-suggested/20 px-1.5 py-0.5 text-[11px] font-medium text-status-suggested hover:bg-status-suggested/35"
            onClick={(e) => {
              e.stopPropagation();
              acceptSuggestion(node.id);
            }}
          >
            <Check size={11} /> Aceitar
          </button>
          <button
            className="flex items-center justify-center gap-1 rounded bg-surface-hover px-1.5 py-0.5 text-[11px] text-secondary hover:text-primary"
            onClick={(e) => {
              e.stopPropagation();
              dismissSuggestion(node.id);
            }}
          >
            <X size={11} /> Dispensar
          </button>
        </div>
      ) : (
        <div className="mt-1.5 h-[3px] w-full overflow-hidden rounded-full bg-surface-hover">
          <div
            className={`h-full rounded-full ${STATUS_BAR[node.status]}`}
            style={{ width: `${Math.round(node.mastery * 100)}%` }}
          />
        </div>
      )}
    </div>
  );
}
