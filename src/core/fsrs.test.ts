import { describe, expect, it } from 'vitest';
import { ensureCard, isDue, rateNode, reviveCard, selectDueNodes, serializeCard } from './fsrs';
import type { ConceptNode } from './types';

const NOW = 1_700_000_000_000;

function node(overrides: Partial<ConceptNode> = {}): ConceptNode {
  return {
    id: 'n-x',
    label: 'X',
    summary: '',
    detail: '',
    mastery: 0.3,
    status: 'learning',
    sources: [],
    createdAt: NOW,
    ...overrides,
  };
}

describe('fsrs wrapper', () => {
  it('ensureCard cria card uma vez e é idempotente', () => {
    const n = node();
    const card = ensureCard(n, NOW);
    expect(card.reps).toBe(0);
    const again = ensureCard({ ...n, fsrs: card }, NOW + 9999);
    expect(again).toBe(card);
  });

  it('serialização ida-e-volta preserva datas', () => {
    const card = ensureCard(node(), NOW);
    const revived = reviveCard(card);
    expect(revived.due.toISOString()).toBe(card.due);
    expect(serializeCard(revived)).toEqual(card);
  });

  it('rateNode reagenda para o futuro e ajusta domínio/status', () => {
    const n = node({ fsrs: ensureCard(node(), NOW) });
    const good = rateNode(n, 'good', NOW);
    expect(new Date(good.fsrs.due).getTime()).toBeGreaterThan(NOW);
    expect(good.mastery).toBeCloseTo(0.45);
    expect(good.status).toBe('learning');
    expect(good.lastReviewedAt).toBe(NOW);

    const easyTwice = rateNode({ ...n, ...good }, 'easy', NOW + 86_400_000);
    expect(easyTwice.mastery).toBeCloseTo(0.7);

    const promoted = rateNode({ ...n, mastery: 0.7 }, 'easy', NOW);
    expect(promoted.status).toBe('mastered');

    const lapsed = rateNode({ ...n, mastery: 0.1 }, 'again', NOW);
    expect(lapsed.mastery).toBe(0);
    expect(lapsed.status).toBe('learning');
  });

  it('isDue/selectDueNodes filtram corretamente', () => {
    const noCard = node({ id: 'a' });
    const due = node({ id: 'b', fsrs: { ...ensureCard(node(), NOW), due: new Date(NOW - 1000).toISOString() } });
    const future = node({ id: 'c', fsrs: { ...ensureCard(node(), NOW), due: new Date(NOW + 1e7).toISOString() } });
    const ghost = node({ id: 'd', status: 'suggested', fsrs: due.fsrs });

    expect(isDue(noCard, NOW)).toBe(false);
    expect(isDue(due, NOW)).toBe(true);
    expect(isDue(future, NOW)).toBe(false);
    expect(isDue(ghost, NOW)).toBe(false);
    expect(selectDueNodes([noCard, due, future, ghost], NOW).map((n) => n.id)).toEqual(['b']);
  });
});
