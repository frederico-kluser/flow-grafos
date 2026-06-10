import { describe, expect, it } from 'vitest';
import { classifyOps } from './classify';
import type { GraphOp } from './schema';

describe('classifyOps', () => {
  it('separa aditivas (auto-aplicar) de destrutivas (proposta)', () => {
    const ops = [
      { op: 'add_node', label: 'A', summary: '' },
      { op: 'suggest_node', label: 'B', summary: '', reason: '' },
      { op: 'update_node', id: 'x' },
      { op: 'set_status', id: 'x', status: 'learning' },
      { op: 'set_mastery', id: 'x', mastery: 0.5 },
      { op: 'add_source', nodeId: 'x', title: 't', url: 'u' },
      { op: 'add_edge', source: 'a', target: 'b', kind: 'crosslink' },
      { op: 'delete_node', id: 'x' },
      { op: 'delete_edge', source: 'a', target: 'b' },
      { op: 'rename_node', id: 'x', label: 'Novo' },
      { op: 'move_node', id: 'x', newParentId: 'y' },
    ] as GraphOp[];

    const { additive, destructive } = classifyOps(ops);
    expect(additive.map((o) => o.op)).toEqual([
      'add_node',
      'suggest_node',
      'update_node',
      'set_status',
      'set_mastery',
      'add_source',
      'add_edge',
    ]);
    expect(destructive.map((o) => o.op)).toEqual([
      'delete_node',
      'delete_edge',
      'rename_node',
      'move_node',
    ]);
  });
});
