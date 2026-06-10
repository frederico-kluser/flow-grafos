import dagre from '@dagrejs/dagre';
import { NODE_HEIGHT, NODE_WIDTH } from './constants';
import type { ConceptEdge, ConceptNode } from './types';

export interface Point {
  x: number;
  y: number;
}

/**
 * Layout hierárquico LR via dagre. Apenas arestas de hierarquia entram no
 * layout (crosslinks distorceriam a árvore). Retorna posições top-left.
 */
export function layoutGraph(nodes: ConceptNode[], edges: ConceptEdge[]): Map<string, Point> {
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: 'LR', nodesep: 24, ranksep: 90 });
  g.setDefaultEdgeLabel(() => ({}));

  for (const node of nodes) {
    g.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  }
  for (const edge of edges) {
    if (edge.kind === 'hierarchy') g.setEdge(edge.source, edge.target);
  }

  dagre.layout(g);

  const positions = new Map<string, Point>();
  for (const node of nodes) {
    const placed = g.node(node.id);
    if (placed) {
      positions.set(node.id, {
        x: placed.x - NODE_WIDTH / 2,
        y: placed.y - NODE_HEIGHT / 2,
      });
    }
  }
  return positions;
}

/**
 * Posiciona apenas os nós ainda sem posição (política padrão: nós existentes
 * — possivelmente arrastados pelo usuário — nunca se movem sozinhos).
 */
export function positionNewNodes(nodes: ConceptNode[], edges: ConceptEdge[]): ConceptNode[] {
  if (nodes.every((n) => n.position)) return nodes;
  const layout = layoutGraph(nodes, edges);
  return nodes.map((n) => (n.position ? n : { ...n, position: layout.get(n.id) ?? { x: 0, y: 0 } }));
}
