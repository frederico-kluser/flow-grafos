import type { GraphOp } from './schema';

export interface ClassifiedOps {
  /** Aplicadas ao vivo, com undo. */
  additive: GraphOp[];
  /** Viram proposta de aprovação no chat (modo híbrido). */
  destructive: GraphOp[];
}

const DESTRUCTIVE_OPS: ReadonlySet<GraphOp['op']> = new Set([
  'delete_node',
  'delete_edge',
  'rename_node',
  'move_node',
]);

/**
 * Divide um patch da IA: adições/enriquecimentos entram automaticamente;
 * remoções e reestruturações exigem aprovação do usuário.
 * (Ações iniciadas pelo usuário não passam por aqui — aplicam direto.)
 */
export function classifyOps(ops: GraphOp[]): ClassifiedOps {
  const additive: GraphOp[] = [];
  const destructive: GraphOp[] = [];
  for (const op of ops) {
    (DESTRUCTIVE_OPS.has(op.op) ? destructive : additive).push(op);
  }
  return { additive, destructive };
}
