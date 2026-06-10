/** Domínio central do Mapa Vivo. Sem dependências de React/DOM. */

export type NodeStatus = 'new' | 'learning' | 'mastered' | 'suggested';

export interface Source {
  title: string;
  url: string;
}

/** Card do ts-fsrs com datas serializadas como ISO string (IndexedDB/JSON-safe). */
export interface SerializedFsrsCard {
  due: string;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  state: number;
  last_review?: string;
}

export interface ConceptNode {
  id: string;
  label: string;
  /** Resumo de 1 linha exibido no nó. */
  summary: string;
  /** Conteúdo completo em markdown (painel do nó). */
  detail: string;
  /** Domínio do conceito, 0..1. */
  mastery: number;
  status: NodeStatus;
  sources: Source[];
  createdAt: number;
  lastReviewedAt?: number;
  fsrs?: SerializedFsrsCard;
  /** Posição no canvas; ausente = ainda não posicionado (dagre posiciona). */
  position?: { x: number; y: number };
  /** Justificativa da IA quando status === 'suggested'. */
  suggestReason?: string;
}

export type EdgeKind = 'hierarchy' | 'crosslink';

export interface ConceptEdge {
  id: string;
  source: string;
  target: string;
  /** Rótulo da proposição (ex.: "é um tipo de"). */
  label?: string;
  kind: EdgeKind;
}

export interface MapMeta {
  /** Resumo rolante da trajetória (eventos antigos dobrados deterministicamente). */
  rollingSummary?: string;
  /** Quantos eventos já foram dobrados no rollingSummary. */
  eventsFolded?: number;
}

export interface MapProject {
  id: string;
  name: string;
  topic: string;
  createdAt: number;
  lastModified: number;
  nodes: ConceptNode[];
  edges: ConceptEdge[];
  meta: MapMeta;
}

export type LearningEventType =
  | 'map.created'
  | 'node.created'
  | 'node.updated'
  | 'node.status_changed'
  | 'node.mastered'
  | 'node.suggested'
  | 'suggestion.accepted'
  | 'suggestion.dismissed'
  | 'node.deleted'
  | 'node.renamed'
  | 'node.moved'
  | 'edge.added'
  | 'edge.deleted'
  | 'chat.user'
  | 'chat.assistant'
  | 'proposal.approved'
  | 'proposal.rejected'
  | 'review.completed'
  | 'quiz.generated';

export interface LearningEvent {
  id: string;
  mapId: string;
  ts: number;
  type: LearningEventType;
  /** Dados denormalizados p/ digest legível: nodeId, label, rating etc. */
  payload: Record<string, unknown>;
}

/** Escopo de uma conversa: 'map' (geral) ou o id de um nó. */
export type ChatScope = string;

export interface PendingProposal {
  id: string;
  /** Operações destrutivas aguardando aprovação (GraphOp serializadas). */
  ops: unknown[];
  status: 'pending' | 'approved' | 'rejected';
}

export interface ChatMessage {
  id: string;
  mapId: string;
  /** Sempre string ('map' ou nodeId) — índices compostos do IndexedDB ignoram undefined. */
  scope: ChatScope;
  ts: number;
  role: 'user' | 'assistant';
  content: string;
  citations?: Source[];
  /** Quantidade de operações aplicadas automaticamente (badge "patch +N"). */
  opsApplied?: number;
  /** Quantidade de operações inválidas ignoradas. */
  opsSkipped?: number;
  proposal?: PendingProposal;
  status: 'streaming' | 'done' | 'error';
}

export interface QuizItem {
  question: string;
  idealAnswer: string;
  hint?: string;
}
