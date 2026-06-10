import { describe, expect, it } from 'vitest';
import { TRAJECTORY_FOLD_BATCH, TRAJECTORY_FOLD_THRESHOLD } from './constants';
import { buildTrajectoryDigest, foldRollingSummary } from './events';
import type { LearningEvent } from './types';

function event(i: number, type: LearningEvent['type'], payload: Record<string, unknown> = {}): LearningEvent {
  return { id: `ev-${i}`, mapId: 'm1', ts: 1_700_000_000_000 + i * 60_000, type, payload };
}

describe('buildTrajectoryDigest', () => {
  it('sem histórico', () => {
    expect(buildTrajectoryDigest([], {})).toBe('(sem histórico ainda)');
  });

  it('inclui resumo rolante e eventos recentes legíveis', () => {
    const events = [
      event(1, 'node.created', { nodeId: 'n-a', label: 'Fotossíntese' }),
      event(2, 'node.mastered', { nodeId: 'n-a', label: 'Fotossíntese' }),
      event(3, 'chat.user', { text: 'o que é fase clara?' }),
    ];
    const digest = buildTrajectoryDigest(events, { rollingSummary: 'Estudou biologia básica.' });
    expect(digest).toContain('Resumo da trajetória até aqui:\nEstudou biologia básica.');
    expect(digest).toContain('- aprendeu o conceito "Fotossíntese"');
    expect(digest).toContain('- DOMINOU "Fotossíntese"');
    expect(digest).toContain('- perguntou: "o que é fase clara?"');
  });

  it('respeita eventsFolded (não repete eventos já dobrados)', () => {
    const events = [
      event(1, 'node.created', { label: 'Antigo' }),
      event(2, 'node.created', { label: 'Recente' }),
    ];
    const digest = buildTrajectoryDigest(events, { eventsFolded: 1 });
    expect(digest).not.toContain('Antigo');
    expect(digest).toContain('Recente');
  });
});

describe('foldRollingSummary', () => {
  it('não dobra abaixo do limiar', () => {
    const events = Array.from({ length: TRAJECTORY_FOLD_THRESHOLD }, (_, i) =>
      event(i, 'node.created', { label: `N${i}` }),
    );
    const meta = foldRollingSummary(events, {});
    expect(meta.eventsFolded).toBeUndefined();
  });

  it('dobra o lote mais antigo com contagens e marcos', () => {
    const events = Array.from({ length: TRAJECTORY_FOLD_THRESHOLD + 1 }, (_, i) =>
      event(i, i === 0 ? 'node.mastered' : 'node.created', { label: `Conceito ${i}` }),
    );
    const meta = foldRollingSummary(events, {});
    expect(meta.eventsFolded).toBe(TRAJECTORY_FOLD_BATCH);
    expect(meta.rollingSummary).toContain(`${TRAJECTORY_FOLD_BATCH} eventos`);
    expect(meta.rollingSummary).toContain('Dominados: Conceito 0');

    // dobra seguinte acumula no resumo
    const more = [...events, ...Array.from({ length: TRAJECTORY_FOLD_THRESHOLD }, (_, i) =>
      event(1000 + i, 'node.created', { label: `Extra ${i}` }),
    )];
    const meta2 = foldRollingSummary(more, meta);
    expect(meta2.eventsFolded).toBe(TRAJECTORY_FOLD_BATCH * 2);
    expect(meta2.rollingSummary!.split('\n')).toHaveLength(2);
  });
});
