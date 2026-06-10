import { describe, expect, it } from 'vitest';
import { buildGraphOutline } from './serialize';
import type { ConceptEdge, ConceptNode } from './types';

function node(id: string, label: string, overrides: Partial<ConceptNode> = {}): ConceptNode {
  return {
    id,
    label,
    summary: '',
    detail: '',
    mastery: 0,
    status: 'new',
    sources: [],
    createdAt: 0,
    ...overrides,
  };
}

describe('buildGraphOutline', () => {
  it('mapa vazio', () => {
    expect(buildGraphOutline([], [])).toBe('(mapa vazio)');
  });

  it('renderiza hierarquia indentada com status, domínio e crosslinks', () => {
    const nodes = [
      node('n-foto', 'Fotossíntese', { status: 'learning', mastery: 0.4, summary: 'conversão de luz' }),
      node('n-clara', 'Fase Clara', { status: 'mastered', mastery: 0.9 }),
      node('n-calvin', 'Ciclo de Calvin'),
      node('n-lacuna', 'Fotorrespiração', { status: 'suggested' }),
    ];
    const edges: ConceptEdge[] = [
      { id: 'e1', source: 'n-foto', target: 'n-clara', kind: 'hierarchy' },
      { id: 'e2', source: 'n-foto', target: 'n-calvin', kind: 'hierarchy' },
      { id: 'e3', source: 'n-clara', target: 'n-calvin', kind: 'crosslink', label: 'fornece ATP para' },
    ];

    const outline = buildGraphOutline(nodes, edges);
    expect(outline).toBe(
      [
        '- [n-foto] Fotossíntese (aprendendo, domínio 40%) — conversão de luz',
        '  - [n-clara] Fase Clara (dominado, domínio 90%)',
        '  - [n-calvin] Ciclo de Calvin (novo, domínio 0%)',
        '- [n-lacuna] Fotorrespiração (sugerido)',
        '',
        'Conexões transversais:',
        '- [n-clara] -> [n-calvin] (fornece ATP para)',
      ].join('\n'),
    );
  });

  it('não duplica nó com múltiplos pais e lida com forest', () => {
    const nodes = [node('a', 'A'), node('b', 'B'), node('c', 'C compartilhado')];
    const edges: ConceptEdge[] = [
      { id: 'e1', source: 'a', target: 'c', kind: 'hierarchy' },
      { id: 'e2', source: 'b', target: 'c', kind: 'hierarchy' },
    ];
    const outline = buildGraphOutline(nodes, edges);
    expect(outline.match(/C compartilhado/g)).toHaveLength(1);
    expect(outline).toContain('- [b] B');
  });
});
