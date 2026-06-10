import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  type Edge,
  type EdgeProps,
} from '@xyflow/react';
import type { EdgeKind } from '../core/types';

export type ConceptFlowEdge = Edge<
  {
    kind: EdgeKind;
    label?: string;
    dimmed: boolean;
  },
  'concept'
>;

export function ConceptEdgeView({
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
}: EdgeProps<ConceptFlowEdge>) {
  const [path, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  });
  const isCrosslink = data?.kind === 'crosslink';

  return (
    <>
      <BaseEdge
        path={path}
        className={data?.dimmed ? 'dimmed' : ''}
        style={{
          stroke: isCrosslink ? 'var(--text-secondary)' : 'var(--accent)',
          strokeWidth: 1.5,
          strokeDasharray: isCrosslink ? '6 4' : undefined,
          opacity: isCrosslink ? 0.7 : 0.9,
        }}
      />
      {data?.label && (
        <EdgeLabelRenderer>
          <span
            className={`pointer-events-none absolute rounded bg-surface px-1.5 py-0.5 text-[10px] text-secondary shadow-sm ${data.dimmed ? 'dimmed' : ''}`}
            style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}
          >
            {data.label}
          </span>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
