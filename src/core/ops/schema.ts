import { z } from 'zod';
import type { ConceptEdge, ConceptNode } from '../types';

/**
 * Operações de patch que a IA (ou a UI) emite para evoluir o grafo.
 * A IA nunca devolve o grafo inteiro — apenas uma lista de operações.
 */

const SourceSchema = z.object({
  title: z.string().min(1),
  // Sem validação de formato: URL quebrada vira link morto, op rejeitada seria pior.
  url: z.string().min(1),
});

const NodeId = z.string().min(1);
const Label = z.string().min(1).max(120);

export const AddNodeSchema = z.object({
  op: z.literal('add_node'),
  id: NodeId.optional(),
  label: Label,
  summary: z.string().max(300).default(''),
  detail: z.string().optional(),
  /** Cria implicitamente uma aresta de hierarquia parentId -> nó. */
  parentId: NodeId.optional(),
  /** Rótulo da aresta de hierarquia implícita. */
  edgeLabel: z.string().max(60).optional(),
  status: z.enum(['new', 'learning']).optional(),
  sources: z.array(SourceSchema).optional(),
});

export const AddEdgeSchema = z.object({
  op: z.literal('add_edge'),
  source: NodeId,
  target: NodeId,
  label: z.string().max(60).optional(),
  kind: z.enum(['hierarchy', 'crosslink']).default('crosslink'),
});

export const UpdateNodeSchema = z.object({
  op: z.literal('update_node'),
  id: NodeId,
  summary: z.string().max(300).optional(),
  detail: z.string().optional(),
  /** Acrescenta ao detail existente em vez de substituir. */
  appendDetail: z.string().optional(),
  sources: z.array(SourceSchema).optional(),
});

export const SuggestNodeSchema = z.object({
  op: z.literal('suggest_node'),
  id: NodeId.optional(),
  label: Label,
  summary: z.string().max(300).default(''),
  parentId: NodeId.optional(),
  reason: z.string().max(300).default(''),
});

export const SetStatusSchema = z.object({
  op: z.literal('set_status'),
  id: NodeId,
  status: z.enum(['new', 'learning', 'mastered']),
});

export const SetMasterySchema = z.object({
  op: z.literal('set_mastery'),
  id: NodeId,
  mastery: z.number().min(0).max(1),
});

export const AddSourceSchema = z.object({
  op: z.literal('add_source'),
  nodeId: NodeId,
  title: z.string().min(1),
  url: z.string().min(1),
});

export const DeleteNodeSchema = z.object({
  op: z.literal('delete_node'),
  id: NodeId,
});

export const DeleteEdgeSchema = z.object({
  op: z.literal('delete_edge'),
  source: NodeId,
  target: NodeId,
});

export const RenameNodeSchema = z.object({
  op: z.literal('rename_node'),
  id: NodeId,
  label: Label,
});

export const MoveNodeSchema = z.object({
  op: z.literal('move_node'),
  id: NodeId,
  newParentId: NodeId,
});

/** Interna (undo de delete_node). Nunca aceita do modelo. */
export const RestoreNodeSchema = z.object({
  op: z.literal('restore_node'),
  node: z.custom<ConceptNode>(),
  edges: z.array(z.custom<ConceptEdge>()),
});

/** Interna (inversa exata de update_node/set_status/etc.). Nunca aceita do modelo. */
export const SetNodeFieldsSchema = z.object({
  op: z.literal('set_node_fields'),
  id: NodeId,
  fields: z.custom<Partial<ConceptNode>>(),
});

export const GraphOpSchema = z.discriminatedUnion('op', [
  AddNodeSchema,
  AddEdgeSchema,
  UpdateNodeSchema,
  SuggestNodeSchema,
  SetStatusSchema,
  SetMasterySchema,
  AddSourceSchema,
  DeleteNodeSchema,
  DeleteEdgeSchema,
  RenameNodeSchema,
  MoveNodeSchema,
  RestoreNodeSchema,
  SetNodeFieldsSchema,
]);

export type GraphOp = z.infer<typeof GraphOpSchema>;
export type AddNodeOp = z.infer<typeof AddNodeSchema>;
export type SuggestNodeOp = z.infer<typeof SuggestNodeSchema>;
export type RestoreNodeOp = z.infer<typeof RestoreNodeSchema>;

/** Resposta completa de um turno do tutor. */
export const TutorResponseSchema = z.object({
  message: z.string(),
  operations: z.array(z.unknown()).default([]),
});

export type TutorResponse = z.infer<typeof TutorResponseSchema>;

/**
 * O schema estrito do response_format declara campos opcionais como nullable;
 * o modelo preenche null e o zod espera ausência — removemos nulls antes do parse.
 */
export function stripNulls(raw: unknown): unknown {
  if (Array.isArray(raw)) return raw.map(stripNulls);
  if (raw !== null && typeof raw === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(raw)) {
      if (v !== null && v !== undefined) out[k] = stripNulls(v);
    }
    return out;
  }
  return raw;
}

export interface ParsedOperations {
  ops: GraphOp[];
  /** Mensagens de erro das operações descartadas (uma falha nunca derruba o patch). */
  errors: string[];
}

/** Valida operação por operação; inválidas são puladas individualmente. */
export function parseOperations(rawOps: unknown[]): ParsedOperations {
  const ops: GraphOp[] = [];
  const errors: string[] = [];
  for (const raw of rawOps) {
    const cleaned = stripNulls(raw);
    const parsed = GraphOpSchema.safeParse(cleaned);
    if (!parsed.success) {
      errors.push(`Operação inválida ${JSON.stringify(cleaned).slice(0, 120)}: ${parsed.error.issues.map((i) => i.message).join('; ')}`);
      continue;
    }
    if (parsed.data.op === 'restore_node' || parsed.data.op === 'set_node_fields') {
      errors.push(`Operação interna ${parsed.data.op} não é aceita do modelo.`);
      continue;
    }
    ops.push(parsed.data);
  }
  return { ops, errors };
}
