import type { ConceptEdge, ConceptNode } from './types';

const STATUS_LABEL: Record<ConceptNode['status'], string> = {
  new: 'novo',
  learning: 'aprendendo',
  mastered: 'dominado',
  suggested: 'sugerido',
};

/**
 * Serializa o grafo como outline markdown compacto para o contexto da IA.
 * Hierarquia indentada + crosslinks listados ao final. Os `detail` ficam de
 * fora (exceto o nó em foco, injetado à parte pelo prompt) para economizar tokens.
 */
export function buildGraphOutline(nodes: ConceptNode[], edges: ConceptEdge[]): string {
  if (nodes.length === 0) return '(mapa vazio)';

  const byId = new Map(nodes.map((n) => [n.id, n]));
  const children = new Map<string, string[]>();
  const hasParent = new Set<string>();

  for (const e of edges) {
    if (e.kind !== 'hierarchy') continue;
    if (!byId.has(e.source) || !byId.has(e.target)) continue;
    children.set(e.source, [...(children.get(e.source) ?? []), e.target]);
    hasParent.add(e.target);
  }

  const roots = nodes.filter((n) => !hasParent.has(n.id));
  const lines: string[] = [];
  const visited = new Set<string>();

  const renderNode = (node: ConceptNode, depth: number) => {
    if (visited.has(node.id)) return;
    visited.add(node.id);
    const indent = '  '.repeat(depth);
    const mastery = node.status === 'suggested' ? '' : `, domínio ${Math.round(node.mastery * 100)}%`;
    const summary = node.summary ? ` — ${node.summary}` : '';
    lines.push(`${indent}- [${node.id}] ${node.label} (${STATUS_LABEL[node.status]}${mastery})${summary}`);
    for (const childId of children.get(node.id) ?? []) {
      const child = byId.get(childId);
      if (child) renderNode(child, depth + 1);
    }
  };

  for (const root of roots) renderNode(root, 0);
  // Nós alcançáveis apenas por ciclo acidental (não deveria ocorrer): lista plano.
  for (const node of nodes) renderNode(node, 0);

  const crosslinks = edges.filter((e) => e.kind === 'crosslink' && byId.has(e.source) && byId.has(e.target));
  if (crosslinks.length > 0) {
    lines.push('');
    lines.push('Conexões transversais:');
    for (const e of crosslinks) {
      const label = e.label ? ` (${e.label})` : '';
      lines.push(`- [${e.source}] -> [${e.target}]${label}`);
    }
  }

  return lines.join('\n');
}
