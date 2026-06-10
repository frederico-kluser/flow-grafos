import { describe, expect, it } from 'vitest';
import { parseOperations, stripNulls } from './schema';

describe('stripNulls', () => {
  it('remove nulls recursivamente preservando valores válidos', () => {
    expect(
      stripNulls({
        op: 'add_node',
        label: 'X',
        detail: null,
        sources: [{ title: 'A', url: 'u', extra: null }],
        mastery: 0,
      }),
    ).toEqual({
      op: 'add_node',
      label: 'X',
      sources: [{ title: 'A', url: 'u' }],
      mastery: 0,
    });
  });
});

describe('parseOperations', () => {
  it('aceita operações válidas com nulls do schema estrito', () => {
    const { ops, errors } = parseOperations([
      {
        op: 'add_node',
        id: null,
        label: 'Fotossíntese',
        summary: 'Processo de conversão de luz',
        detail: null,
        parentId: null,
        newParentId: null,
        edgeLabel: null,
        status: null,
        mastery: null,
        reason: null,
        source: null,
        target: null,
        kind: null,
        nodeId: null,
        title: null,
        url: null,
        sources: null,
      },
      { op: 'add_edge', source: 'a', target: 'b', kind: 'crosslink', label: 'alimenta' },
    ]);
    expect(errors).toEqual([]);
    expect(ops).toHaveLength(2);
    expect(ops[0]).toMatchObject({ op: 'add_node', label: 'Fotossíntese' });
  });

  it('pula operações inválidas individualmente sem derrubar o patch', () => {
    const { ops, errors } = parseOperations([
      { op: 'add_node', label: 'Válida', summary: '' },
      { op: 'operacao_inexistente', label: 'x' },
      { op: 'set_mastery', id: 'n-x', mastery: 5 }, // fora do range
    ]);
    expect(ops).toHaveLength(1);
    expect(errors).toHaveLength(2);
  });

  it('rejeita operações internas vindas do modelo', () => {
    const { ops, errors } = parseOperations([
      { op: 'restore_node', node: { id: 'x' }, edges: [] },
      { op: 'set_node_fields', id: 'x', fields: {} },
    ]);
    expect(ops).toHaveLength(0);
    expect(errors).toHaveLength(2);
  });

  it('aplica defaults (kind crosslink, summary vazio)', () => {
    const { ops } = parseOperations([{ op: 'add_edge', source: 'a', target: 'b' }]);
    expect(ops[0]).toMatchObject({ kind: 'crosslink' });
  });
});
