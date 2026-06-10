import { describe, expect, it } from 'vitest';
import type { ConceptEdge, ConceptNode } from '../types';
import { applyOps } from './apply';
import type { GraphOp } from './schema';

const NOW = 1_700_000_000_000;

function baseGraph(): { nodes: ConceptNode[]; edges: ConceptEdge[] } {
  const nodes: ConceptNode[] = [
    {
      id: 'n-raiz',
      label: 'Raiz',
      summary: 'conceito raiz',
      detail: 'detalhe da raiz',
      mastery: 0.5,
      status: 'learning',
      sources: [{ title: 'Fonte A', url: 'https://a.com' }],
      createdAt: NOW - 1000,
    },
    {
      id: 'n-filho',
      label: 'Filho',
      summary: '',
      detail: '',
      mastery: 0,
      status: 'new',
      sources: [],
      createdAt: NOW - 500,
    },
  ];
  const edges: ConceptEdge[] = [
    { id: 'e:n-raiz->n-filho', source: 'n-raiz', target: 'n-filho', kind: 'hierarchy' },
  ];
  return { nodes, edges };
}

describe('applyOps', () => {
  it('adiciona nó com pai e cria aresta de hierarquia implícita', () => {
    const { nodes, edges } = baseGraph();
    const r = applyOps(nodes, edges, [
      { op: 'add_node', label: 'Neto', summary: 'um neto', parentId: 'n-filho', edgeLabel: 'contém' },
    ] as GraphOp[], NOW);
    expect(r.errors).toEqual([]);
    expect(r.nodes).toHaveLength(3);
    const neto = r.nodes.find((n) => n.label === 'Neto')!;
    expect(neto.id).toBe('n-neto');
    expect(neto.status).toBe('new');
    const edge = r.edges.find((e) => e.target === 'n-neto')!;
    expect(edge.source).toBe('n-filho');
    expect(edge.kind).toBe('hierarchy');
    expect(edge.label).toBe('contém');
    // entrada original intocada (imutabilidade)
    expect(nodes).toHaveLength(2);
    expect(edges).toHaveLength(1);
  });

  it('remapeia id colidente e resolve referências subsequentes no mesmo batch', () => {
    const { nodes, edges } = baseGraph();
    const r = applyOps(nodes, edges, [
      { op: 'add_node', id: 'n-raiz', label: 'Outra Raiz', summary: '' },
      { op: 'add_node', label: 'Filho da Outra', summary: '', parentId: 'n-raiz' },
    ] as GraphOp[], NOW);
    const outra = r.nodes.find((n) => n.label === 'Outra Raiz')!;
    expect(outra.id).toBe('n-raiz-2');
    // o parentId 'n-raiz' do segundo op foi remapeado para o novo nó
    const childEdge = r.edges.find((e) => e.target === r.nodes.find((n) => n.label === 'Filho da Outra')!.id)!;
    expect(childEdge.source).toBe('n-raiz-2');
  });

  it('ignora nó duplicado exato (mesmo id e label)', () => {
    const { nodes, edges } = baseGraph();
    const r = applyOps(nodes, edges, [
      { op: 'add_node', id: 'n-raiz', label: 'Raiz', summary: 'de novo' },
    ] as GraphOp[], NOW);
    expect(r.nodes).toHaveLength(2);
    expect(r.errors).toHaveLength(1);
  });

  it('suggest_node cria fantasma com razão', () => {
    const { nodes, edges } = baseGraph();
    const r = applyOps(nodes, edges, [
      { op: 'suggest_node', label: 'Lacuna', summary: 's', parentId: 'n-raiz', reason: 'falta isso' },
    ] as GraphOp[], NOW);
    const ghost = r.nodes.find((n) => n.label === 'Lacuna')!;
    expect(ghost.status).toBe('suggested');
    expect(ghost.suggestReason).toBe('falta isso');
    expect(r.events.some((e) => e.type === 'node.suggested')).toBe(true);
  });

  it('add_edge deduplica, rejeita self-loop e referência desconhecida', () => {
    const { nodes, edges } = baseGraph();
    const r = applyOps(nodes, edges, [
      { op: 'add_edge', source: 'n-raiz', target: 'n-filho', kind: 'crosslink' }, // já existe como hierarchy? id igual
      { op: 'add_edge', source: 'n-filho', target: 'n-filho', kind: 'crosslink' },
      { op: 'add_edge', source: 'n-x', target: 'n-filho', kind: 'crosslink' },
    ] as GraphOp[], NOW);
    expect(r.edges).toHaveLength(1); // nada novo: dup (mesmo par), self-loop, desconhecido
    expect(r.errors).toHaveLength(2);
  });

  it('update_node com appendDetail concatena e mescla fontes sem duplicar', () => {
    const { nodes, edges } = baseGraph();
    const r = applyOps(nodes, edges, [
      {
        op: 'update_node',
        id: 'n-raiz',
        appendDetail: 'mais conteúdo',
        sources: [
          { title: 'Fonte A duplicada', url: 'https://a.com' },
          { title: 'Fonte B', url: 'https://b.com' },
        ],
      },
    ] as GraphOp[], NOW);
    const raiz = r.nodes.find((n) => n.id === 'n-raiz')!;
    expect(raiz.detail).toBe('detalhe da raiz\n\nmais conteúdo');
    expect(raiz.sources).toHaveLength(2);
    expect(raiz.sources[0].title).toBe('Fonte A'); // original mantida
  });

  it('delete_node cascateia arestas e a inversa restaura tudo', () => {
    const { nodes, edges } = baseGraph();
    const del = applyOps(nodes, edges, [{ op: 'delete_node', id: 'n-raiz' }] as GraphOp[], NOW);
    expect(del.nodes).toHaveLength(1);
    expect(del.edges).toHaveLength(0);

    const undo = applyOps(del.nodes, del.edges, del.inverse, NOW);
    expect(undo.nodes).toHaveLength(2);
    expect(undo.edges).toHaveLength(1);
    expect(undo.nodes.find((n) => n.id === 'n-raiz')!.detail).toBe('detalhe da raiz');
  });

  it('inversa de um batch completo devolve o grafo original (round-trip)', () => {
    const { nodes, edges } = baseGraph();
    const ops: GraphOp[] = [
      { op: 'add_node', label: 'Novo A', summary: 'a', parentId: 'n-raiz' },
      { op: 'rename_node', id: 'n-filho', label: 'Filho Renomeado' },
      { op: 'set_mastery', id: 'n-raiz', mastery: 0.9 },
      { op: 'set_status', id: 'n-filho', status: 'learning' },
      { op: 'delete_node', id: 'n-filho' },
    ] as GraphOp[];
    const fwd = applyOps(nodes, edges, ops, NOW);
    expect(fwd.errors).toEqual([]);
    const back = applyOps(fwd.nodes, fwd.edges, fwd.inverse, NOW);
    expect(back.errors).toEqual([]);

    const sortById = <T extends { id: string }>(xs: T[]) => [...xs].sort((a, b) => a.id.localeCompare(b.id));
    expect(sortById(back.nodes)).toEqual(sortById(nodes));
    expect(sortById(back.edges)).toEqual(sortById(edges));
  });

  it('move_node troca o pai e bloqueia ciclos', () => {
    const { nodes, edges } = baseGraph();
    const withGrandchild = applyOps(nodes, edges, [
      { op: 'add_node', id: 'n-neto', label: 'Neto', summary: '', parentId: 'n-filho' },
    ] as GraphOp[], NOW);

    // mover n-raiz para baixo de n-neto criaria ciclo
    const cyc = applyOps(withGrandchild.nodes, withGrandchild.edges, [
      { op: 'move_node', id: 'n-raiz', newParentId: 'n-neto' },
    ] as GraphOp[], NOW);
    expect(cyc.errors).toHaveLength(1);

    // mover n-neto para baixo de n-raiz é válido
    const ok = applyOps(withGrandchild.nodes, withGrandchild.edges, [
      { op: 'move_node', id: 'n-neto', newParentId: 'n-raiz' },
    ] as GraphOp[], NOW);
    expect(ok.errors).toEqual([]);
    const parentEdge = ok.edges.find((e) => e.kind === 'hierarchy' && e.target === 'n-neto')!;
    expect(parentEdge.source).toBe('n-raiz');

    // inversa devolve ao pai original
    const undone = applyOps(ok.nodes, ok.edges, ok.inverse, NOW);
    const restored = undone.edges.find((e) => e.kind === 'hierarchy' && e.target === 'n-neto')!;
    expect(restored.source).toBe('n-filho');
  });

  it('referências desconhecidas viram erros sem derrubar o resto do batch', () => {
    const { nodes, edges } = baseGraph();
    const r = applyOps(nodes, edges, [
      { op: 'update_node', id: 'n-fantasma', summary: 'x' },
      { op: 'add_node', label: 'Válido', summary: '' },
    ] as GraphOp[], NOW);
    expect(r.errors).toHaveLength(1);
    expect(r.nodes).toHaveLength(3);
  });
});
