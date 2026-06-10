import type { ConceptEdge, ConceptNode, LearningEventType } from '../types';
import { edgeId, slugId } from '../id';
import type { GraphOp } from './schema';

export interface EventDraft {
  type: LearningEventType;
  payload: Record<string, unknown>;
}

export interface ApplyResult {
  nodes: ConceptNode[];
  edges: ConceptEdge[];
  /** Operações inversas em ordem reversa: aplicá-las desfaz o batch. */
  inverse: GraphOp[];
  /** Operações efetivamente aplicadas (após remapeamento de ids). */
  applied: GraphOp[];
  /** Rascunhos de eventos da trajetória (caller adiciona id/mapId/ts). */
  events: EventDraft[];
  /** Operações puladas e por quê. */
  errors: string[];
}

function dedupeSources(existing: { title: string; url: string }[], incoming: { title: string; url: string }[]) {
  const byUrl = new Map(existing.map((s) => [s.url, s]));
  for (const s of incoming) {
    if (!byUrl.has(s.url)) byUrl.set(s.url, s);
  }
  return [...byUrl.values()];
}

/**
 * Aplica um batch de operações ao grafo. Pura e imutável: nunca toca nos
 * arrays de entrada. Operações inválidas (referências desconhecidas, ciclos)
 * são puladas individualmente — um patch parcialmente válido aplica o que der.
 */
export function applyOps(
  inputNodes: ConceptNode[],
  inputEdges: ConceptEdge[],
  ops: GraphOp[],
  now: number = Date.now(),
): ApplyResult {
  const nodes = new Map(inputNodes.map((n) => [n.id, n]));
  const edges = new Map(inputEdges.map((e) => [e.id, e]));
  const inverse: GraphOp[] = [];
  const applied: GraphOp[] = [];
  const events: EventDraft[] = [];
  const errors: string[] = [];
  /** Remapeia ids fornecidos pelo modelo que colidiram com ids existentes. */
  const idMap = new Map<string, string>();

  const resolve = (id: string) => idMap.get(id) ?? id;

  const uniqueNodeId = (wanted: string): string => {
    if (!nodes.has(wanted)) return wanted;
    for (let i = 2; ; i++) {
      const candidate = `${wanted}-${i}`;
      if (!nodes.has(candidate)) return candidate;
    }
  };

  /** newParentId é descendente de id via hierarquia? (evita ciclo em move_node) */
  const isDescendant = (ancestorId: string, maybeDescendantId: string): boolean => {
    const stack = [ancestorId];
    const seen = new Set<string>();
    while (stack.length) {
      const cur = stack.pop()!;
      if (cur === maybeDescendantId) return true;
      if (seen.has(cur)) continue;
      seen.add(cur);
      for (const e of edges.values()) {
        if (e.kind === 'hierarchy' && e.source === cur) stack.push(e.target);
      }
    }
    return false;
  };

  const addHierarchyEdge = (parentId: string, childId: string, label?: string) => {
    const id = edgeId(parentId, childId);
    if (edges.has(id)) return null;
    const edge: ConceptEdge = { id, source: parentId, target: childId, label, kind: 'hierarchy' };
    edges.set(id, edge);
    return edge;
  };

  const insertNode = (
    op: Extract<GraphOp, { op: 'add_node' | 'suggest_node' }>,
    status: ConceptNode['status'],
  ) => {
    const wanted = op.id ?? slugId(op.label);
    const existing = nodes.get(wanted);
    if (existing && existing.label.trim().toLowerCase() === op.label.trim().toLowerCase()) {
      errors.push(`Nó duplicado ignorado: ${wanted} ("${op.label}") já existe.`);
      return;
    }
    const finalId = uniqueNodeId(wanted);
    if (op.id) idMap.set(op.id, finalId);

    const node: ConceptNode = {
      id: finalId,
      label: op.label,
      summary: op.summary ?? '',
      detail: op.op === 'add_node' ? (op.detail ?? '') : '',
      mastery: 0,
      status,
      sources: op.op === 'add_node' ? (op.sources ?? []) : [],
      createdAt: now,
      ...(op.op === 'suggest_node' && op.reason ? { suggestReason: op.reason } : {}),
    };
    nodes.set(finalId, node);
    applied.push({ ...op, id: finalId });
    inverse.push({ op: 'delete_node', id: finalId });
    events.push({
      type: op.op === 'suggest_node' ? 'node.suggested' : 'node.created',
      payload: { nodeId: finalId, label: op.label, ...(op.op === 'suggest_node' ? { reason: op.reason } : {}) },
    });

    if (op.parentId) {
      const parentId = resolve(op.parentId);
      if (!nodes.has(parentId)) {
        errors.push(`Pai desconhecido "${op.parentId}" — nó "${op.label}" adicionado sem pai.`);
      } else {
        const edgeLabel = op.op === 'add_node' ? op.edgeLabel : undefined;
        const edge = addHierarchyEdge(parentId, finalId, edgeLabel);
        if (edge) events.push({ type: 'edge.added', payload: { source: parentId, target: finalId, kind: 'hierarchy' } });
        // delete_node (inversa acima) já remove arestas incidentes.
      }
    }
  };

  for (const op of ops) {
    switch (op.op) {
      case 'add_node':
        insertNode(op, op.status ?? 'new');
        break;

      case 'suggest_node':
        insertNode(op, 'suggested');
        break;

      case 'add_edge': {
        const source = resolve(op.source);
        const target = resolve(op.target);
        if (source === target) {
          errors.push(`Aresta ignorada: origem e destino iguais (${source}).`);
          break;
        }
        if (!nodes.has(source) || !nodes.has(target)) {
          errors.push(`Aresta ignorada: nó desconhecido (${op.source} -> ${op.target}).`);
          break;
        }
        const id = edgeId(source, target);
        if (edges.has(id)) break; // duplicata silenciosa (modelo repetindo patch)
        const edge: ConceptEdge = { id, source, target, label: op.label, kind: op.kind };
        edges.set(id, edge);
        applied.push({ ...op, source, target });
        inverse.push({ op: 'delete_edge', source, target });
        events.push({ type: 'edge.added', payload: { source, target, kind: op.kind, label: op.label } });
        break;
      }

      case 'update_node': {
        const id = resolve(op.id);
        const node = nodes.get(id);
        if (!node) {
          errors.push(`update_node ignorado: nó "${op.id}" não existe.`);
          break;
        }
        const prior: Partial<ConceptNode> = {
          summary: node.summary,
          detail: node.detail,
          sources: node.sources,
        };
        const next: ConceptNode = {
          ...node,
          summary: op.summary ?? node.summary,
          detail: op.appendDetail
            ? `${node.detail ? `${node.detail}\n\n` : ''}${op.appendDetail}`
            : (op.detail ?? node.detail),
          sources: op.sources ? dedupeSources(node.sources, op.sources) : node.sources,
        };
        nodes.set(id, next);
        applied.push({ ...op, id });
        inverse.push({ op: 'set_node_fields', id, fields: prior });
        events.push({ type: 'node.updated', payload: { nodeId: id, label: node.label } });
        break;
      }

      case 'set_status': {
        const id = resolve(op.id);
        const node = nodes.get(id);
        if (!node) {
          errors.push(`set_status ignorado: nó "${op.id}" não existe.`);
          break;
        }
        if (node.status === op.status) break;
        nodes.set(id, { ...node, status: op.status });
        applied.push({ ...op, id });
        inverse.push({ op: 'set_node_fields', id, fields: { status: node.status } });
        events.push({
          type:
            node.status === 'suggested'
              ? 'suggestion.accepted'
              : op.status === 'mastered'
                ? 'node.mastered'
                : 'node.status_changed',
          payload: { nodeId: id, label: node.label, from: node.status, to: op.status },
        });
        break;
      }

      case 'set_mastery': {
        const id = resolve(op.id);
        const node = nodes.get(id);
        if (!node) {
          errors.push(`set_mastery ignorado: nó "${op.id}" não existe.`);
          break;
        }
        const mastery = Math.max(0, Math.min(1, op.mastery));
        nodes.set(id, { ...node, mastery });
        applied.push({ ...op, id, mastery });
        inverse.push({ op: 'set_node_fields', id, fields: { mastery: node.mastery } });
        events.push({ type: 'node.updated', payload: { nodeId: id, label: node.label, mastery } });
        break;
      }

      case 'add_source': {
        const id = resolve(op.nodeId);
        const node = nodes.get(id);
        if (!node) {
          errors.push(`add_source ignorado: nó "${op.nodeId}" não existe.`);
          break;
        }
        if (node.sources.some((s) => s.url === op.url)) break;
        nodes.set(id, { ...node, sources: [...node.sources, { title: op.title, url: op.url }] });
        applied.push({ ...op, nodeId: id });
        inverse.push({ op: 'set_node_fields', id, fields: { sources: node.sources } });
        events.push({ type: 'node.updated', payload: { nodeId: id, label: node.label, source: op.url } });
        break;
      }

      case 'delete_node': {
        const id = resolve(op.id);
        const node = nodes.get(id);
        if (!node) {
          errors.push(`delete_node ignorado: nó "${op.id}" não existe.`);
          break;
        }
        const removedEdges = [...edges.values()].filter((e) => e.source === id || e.target === id);
        for (const e of removedEdges) edges.delete(e.id);
        nodes.delete(id);
        applied.push({ ...op, id });
        inverse.push({ op: 'restore_node', node, edges: removedEdges });
        events.push({
          type: node.status === 'suggested' ? 'suggestion.dismissed' : 'node.deleted',
          payload: { nodeId: id, label: node.label },
        });
        break;
      }

      case 'delete_edge': {
        const source = resolve(op.source);
        const target = resolve(op.target);
        const id = edgeId(source, target);
        const edge = edges.get(id);
        if (!edge) {
          errors.push(`delete_edge ignorado: aresta ${source} -> ${target} não existe.`);
          break;
        }
        edges.delete(id);
        applied.push({ ...op, source, target });
        inverse.push({ op: 'add_edge', source, target, label: edge.label, kind: edge.kind });
        events.push({ type: 'edge.deleted', payload: { source, target } });
        break;
      }

      case 'rename_node': {
        const id = resolve(op.id);
        const node = nodes.get(id);
        if (!node) {
          errors.push(`rename_node ignorado: nó "${op.id}" não existe.`);
          break;
        }
        if (node.label === op.label) break;
        nodes.set(id, { ...node, label: op.label });
        applied.push({ ...op, id });
        inverse.push({ op: 'rename_node', id, label: node.label });
        events.push({ type: 'node.renamed', payload: { nodeId: id, from: node.label, to: op.label } });
        break;
      }

      case 'move_node': {
        const id = resolve(op.id);
        const newParentId = resolve(op.newParentId);
        const node = nodes.get(id);
        if (!node || !nodes.has(newParentId)) {
          errors.push(`move_node ignorado: nó "${op.id}" ou pai "${op.newParentId}" não existe.`);
          break;
        }
        if (id === newParentId || isDescendant(id, newParentId)) {
          errors.push(`move_node ignorado: mover "${id}" para "${newParentId}" criaria um ciclo.`);
          break;
        }
        const oldParentEdges = [...edges.values()].filter((e) => e.kind === 'hierarchy' && e.target === id);
        if (oldParentEdges.some((e) => e.source === newParentId)) break; // já é filho deste pai
        for (const e of oldParentEdges) edges.delete(e.id);
        addHierarchyEdge(newParentId, id);
        applied.push({ ...op, id, newParentId });
        const oldParent = oldParentEdges[0];
        inverse.push(
          oldParent
            ? { op: 'move_node', id, newParentId: oldParent.source }
            : { op: 'delete_edge', source: newParentId, target: id },
        );
        events.push({
          type: 'node.moved',
          payload: { nodeId: id, label: node.label, from: oldParent?.source ?? null, to: newParentId },
        });
        break;
      }

      case 'restore_node': {
        if (nodes.has(op.node.id)) {
          errors.push(`restore_node ignorado: nó "${op.node.id}" já existe.`);
          break;
        }
        nodes.set(op.node.id, op.node);
        for (const e of op.edges) {
          if (nodes.has(e.source) && nodes.has(e.target) && !edges.has(e.id)) edges.set(e.id, e);
        }
        applied.push(op);
        inverse.push({ op: 'delete_node', id: op.node.id });
        events.push({ type: 'node.created', payload: { nodeId: op.node.id, label: op.node.label, restored: true } });
        break;
      }

      case 'set_node_fields': {
        const id = resolve(op.id);
        const node = nodes.get(id);
        if (!node) {
          errors.push(`set_node_fields ignorado: nó "${op.id}" não existe.`);
          break;
        }
        const prior: Partial<ConceptNode> = {};
        for (const key of Object.keys(op.fields) as (keyof ConceptNode)[]) {
          (prior as Record<string, unknown>)[key] = node[key];
        }
        nodes.set(id, { ...node, ...op.fields });
        applied.push({ ...op, id });
        inverse.push({ op: 'set_node_fields', id, fields: prior });
        events.push({ type: 'node.updated', payload: { nodeId: id, label: node.label } });
        break;
      }
    }
  }

  return {
    nodes: [...nodes.values()],
    edges: [...edges.values()],
    inverse: inverse.reverse(),
    applied,
    events,
    errors,
  };
}
