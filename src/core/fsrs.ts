import { createEmptyCard, fsrs, generatorParameters, Rating, type Card, type Grade } from 'ts-fsrs';
import type { ConceptNode, SerializedFsrsCard } from './types';

/** Agendador FSRS compartilhado (parâmetros padrão + fuzz). */
const scheduler = fsrs(generatorParameters({ enable_fuzz: true }));

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';

export const RATING_LABEL: Record<ReviewRating, string> = {
  again: 'De novo',
  hard: 'Difícil',
  good: 'Bom',
  easy: 'Fácil',
};

const RATING_MAP: Record<ReviewRating, Grade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
};

/** Reforço de domínio por avaliação (clampado em 0..1). */
const MASTERY_DELTA: Record<ReviewRating, number> = {
  again: -0.2,
  hard: 0.05,
  good: 0.15,
  easy: 0.25,
};

/** Domínio a partir do qual o nó é promovido a "dominado". */
const MASTERY_PROMOTE = 0.8;

export function serializeCard(card: Card): SerializedFsrsCard {
  return {
    ...card,
    due: card.due.toISOString(),
    last_review: card.last_review ? card.last_review.toISOString() : undefined,
  };
}

export function reviveCard(s: SerializedFsrsCard): Card {
  return {
    ...s,
    due: new Date(s.due),
    last_review: s.last_review ? new Date(s.last_review) : undefined,
  };
}

/** Cria o card na primeira vez que o nó entra em aprendizado/revisão. */
export function ensureCard(node: ConceptNode, now: number): SerializedFsrsCard {
  return node.fsrs ?? serializeCard(createEmptyCard(new Date(now)));
}

export interface ReviewOutcome {
  fsrs: SerializedFsrsCard;
  lastReviewedAt: number;
  mastery: number;
  status: ConceptNode['status'];
}

/** Avalia uma revisão: reagenda via FSRS e ajusta domínio/status. */
export function rateNode(node: ConceptNode, rating: ReviewRating, now: number): ReviewOutcome {
  const card = reviveCard(ensureCard(node, now));
  const { card: next } = scheduler.next(card, new Date(now), RATING_MAP[rating]);
  const mastery = Math.max(0, Math.min(1, node.mastery + MASTERY_DELTA[rating]));
  const status = mastery >= MASTERY_PROMOTE ? 'mastered' : 'learning';
  return {
    fsrs: serializeCard(next),
    lastReviewedAt: now,
    mastery,
    status,
  };
}

export function isDue(node: ConceptNode, now: number): boolean {
  if (!node.fsrs || node.status === 'suggested') return false;
  return new Date(node.fsrs.due).getTime() <= now;
}

export function selectDueNodes(nodes: ConceptNode[], now: number): ConceptNode[] {
  return nodes
    .filter((n) => isDue(n, now))
    .sort((a, b) => new Date(a.fsrs!.due).getTime() - new Date(b.fsrs!.due).getTime());
}

export function nextDue(node: ConceptNode): Date | null {
  return node.fsrs ? new Date(node.fsrs.due) : null;
}
