import { Check, TriangleAlert, X } from 'lucide-react';
import type { GraphOp } from '../../core/ops/schema';
import type { PendingProposal } from '../../core/types';
import { useChatStore } from '../../store/useChatStore';
import { useMapStore } from '../../store/useMapStore';

function describeOp(op: GraphOp, labelOf: (id: string) => string): string {
  switch (op.op) {
    case 'delete_node':
      return `Excluir o nó "${labelOf(op.id)}" (e suas conexões)`;
    case 'delete_edge':
      return `Remover a conexão ${labelOf(op.source)} → ${labelOf(op.target)}`;
    case 'rename_node':
      return `Renomear "${labelOf(op.id)}" para "${op.label}"`;
    case 'move_node':
      return `Mover "${labelOf(op.id)}" para baixo de "${labelOf(op.newParentId)}"`;
    default:
      return op.op;
  }
}

export function ProposalCard({ messageId, proposal }: { messageId: string; proposal: PendingProposal }) {
  const nodes = useMapStore((s) => s.nodes);
  const approve = useChatStore((s) => s.approveProposal);
  const reject = useChatStore((s) => s.rejectProposal);

  const labelOf = (id: string) => nodes.find((n) => n.id === id)?.label ?? id;
  const ops = proposal.ops as GraphOp[];

  return (
    <div className="mt-2 rounded-lg border border-status-learning/50 bg-status-learning/10 p-2.5 text-sm">
      <div className="mb-1.5 flex items-center gap-1.5 font-medium text-status-learning">
        <TriangleAlert size={14} />
        A IA propõe reestruturar o mapa
      </div>
      <ul className="mb-2 space-y-1 text-[13px] text-primary">
        {ops.map((op, i) => (
          <li key={i}>• {describeOp(op, labelOf)}</li>
        ))}
      </ul>
      {proposal.status === 'pending' ? (
        <div className="flex gap-2">
          <button
            className="flex items-center gap-1 rounded bg-status-mastered/90 px-2.5 py-1 text-xs font-medium text-white hover:bg-status-mastered"
            onClick={() => approve(messageId)}
          >
            <Check size={13} /> Aprovar
          </button>
          <button
            className="flex items-center gap-1 rounded bg-surface-hover px-2.5 py-1 text-xs text-secondary hover:text-primary"
            onClick={() => reject(messageId)}
          >
            <X size={13} /> Rejeitar
          </button>
        </div>
      ) : (
        <span className="text-xs text-secondary">
          {proposal.status === 'approved' ? '✓ Aplicada (use ↶ para desfazer)' : '✕ Rejeitada'}
        </span>
      )}
    </div>
  );
}
