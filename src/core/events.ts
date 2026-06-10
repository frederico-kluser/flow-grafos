import {
  TRAJECTORY_FOLD_BATCH,
  TRAJECTORY_FOLD_THRESHOLD,
  TRAJECTORY_RECENT_EVENTS,
} from './constants';
import type { LearningEvent, MapMeta } from './types';

/** Linha compacta PT-BR de um evento, para o digest enviado à IA. */
export function describeEvent(e: LearningEvent): string {
  const p = e.payload as Record<string, string | undefined>;
  const label = p.label ?? p.nodeId ?? '?';
  switch (e.type) {
    case 'map.created':
      return `mapa criado sobre "${p.topic ?? label}"`;
    case 'node.created':
      return `aprendeu o conceito "${label}"`;
    case 'node.updated':
      return `aprofundou "${label}"`;
    case 'node.status_changed':
      return `"${label}" passou de ${p.from} para ${p.to}`;
    case 'node.mastered':
      return `DOMINOU "${label}"`;
    case 'node.suggested':
      return `IA sugeriu a lacuna "${label}"`;
    case 'suggestion.accepted':
      return `aceitou estudar "${label}"`;
    case 'suggestion.dismissed':
      return `dispensou a sugestão "${label}"`;
    case 'node.deleted':
      return `removeu "${label}"`;
    case 'node.renamed':
      return `renomeou "${p.from}" para "${p.to}"`;
    case 'node.moved':
      return `moveu "${label}" para baixo de "${p.to}"`;
    case 'edge.added':
      return `conectou ${p.source} -> ${p.target}`;
    case 'edge.deleted':
      return `desconectou ${p.source} -> ${p.target}`;
    case 'chat.user':
      return `perguntou: "${(p.text ?? '').slice(0, 80)}"`;
    case 'chat.assistant':
      return `tutor respondeu sobre ${p.scope === 'map' || !p.scope ? 'o mapa' : `o nó ${p.scope}`}`;
    case 'proposal.approved':
      return `aprovou reestruturação proposta pela IA`;
    case 'proposal.rejected':
      return `rejeitou reestruturação proposta pela IA`;
    case 'review.completed':
      return `revisou "${label}" (resultado: ${p.rating})`;
    case 'quiz.generated':
      return `gerou quiz de "${label}"`;
  }
}

/**
 * Digest determinístico da trajetória para o contexto da IA:
 * resumo rolante (eventos antigos dobrados) + últimos N eventos crus.
 */
export function buildTrajectoryDigest(events: LearningEvent[], meta: MapMeta): string {
  const parts: string[] = [];
  if (meta.rollingSummary) {
    parts.push(`Resumo da trajetória até aqui:\n${meta.rollingSummary}`);
  }
  const unfolded = events.slice(meta.eventsFolded ?? 0);
  const recent = unfolded.slice(-TRAJECTORY_RECENT_EVENTS);
  if (recent.length > 0) {
    parts.push(`Eventos recentes:\n${recent.map((e) => `- ${describeEvent(e)}`).join('\n')}`);
  }
  return parts.length > 0 ? parts.join('\n\n') : '(sem histórico ainda)';
}

/**
 * Dobra deterministicamente o lote mais antigo de eventos não-dobrados no
 * resumo rolante (sem chamada de IA: contagens + marcos notáveis).
 * Retorna meta inalterada se ainda não atingiu o limiar.
 */
export function foldRollingSummary(events: LearningEvent[], meta: MapMeta): MapMeta {
  const folded = meta.eventsFolded ?? 0;
  if (events.length - folded <= TRAJECTORY_FOLD_THRESHOLD) return meta;

  const batch = events.slice(folded, folded + TRAJECTORY_FOLD_BATCH);
  const counts = new Map<string, number>();
  const created: string[] = [];
  const mastered: string[] = [];
  for (const e of batch) {
    counts.set(e.type, (counts.get(e.type) ?? 0) + 1);
    const label = (e.payload as Record<string, string | undefined>).label;
    if (e.type === 'node.created' && label) created.push(label);
    if (e.type === 'node.mastered' && label) mastered.push(label);
  }

  const lines: string[] = [];
  const start = new Date(batch[0].ts).toLocaleDateString('pt-BR');
  const end = new Date(batch[batch.length - 1].ts).toLocaleDateString('pt-BR');
  lines.push(`Período ${start} a ${end}: ${batch.length} eventos.`);
  if (created.length > 0) {
    lines.push(`Conceitos estudados: ${created.slice(0, 15).join(', ')}${created.length > 15 ? '…' : ''}.`);
  }
  if (mastered.length > 0) {
    lines.push(`Dominados: ${mastered.join(', ')}.`);
  }
  const reviews = counts.get('review.completed') ?? 0;
  const chats = counts.get('chat.user') ?? 0;
  if (reviews || chats) {
    lines.push(`${chats} perguntas ao tutor, ${reviews} revisões concluídas.`);
  }

  const rollingSummary = [meta.rollingSummary, lines.join(' ')].filter(Boolean).join('\n');
  return { ...meta, rollingSummary, eventsFolded: folded + batch.length };
}
