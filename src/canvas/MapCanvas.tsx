import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Connection,
  type NodeChange,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useEffect, useMemo } from 'react';
import type { ConceptNode } from '../core/types';
import { useChatStore } from '../store/useChatStore';
import { useMapStore } from '../store/useMapStore';
import { ConceptEdgeView, type ConceptFlowEdge } from './ConceptEdgeView';
import { ConceptNodeView, type ConceptFlowNode } from './ConceptNodeView';

const nodeTypes = { concept: ConceptNodeView };
const edgeTypes = { concept: ConceptEdgeView };

const STATUS_COLOR: Record<ConceptNode['status'], string> = {
  new: '#60a5fa',
  learning: '#f59e0b',
  mastered: '#10b981',
  suggested: '#a78bfa',
};

/** Enquadra os nós recém-adicionados pela IA quando eles chegam. */
function FitNewNodes() {
  const lastAddedIds = useMapStore((s) => s.lastAddedIds);
  const { fitView } = useReactFlow();
  useEffect(() => {
    if (lastAddedIds.length === 0) return;
    const t = setTimeout(() => {
      void fitView({
        nodes: lastAddedIds.map((id) => ({ id })),
        duration: 600,
        padding: 0.4,
        maxZoom: 1,
      });
    }, 80);
    return () => clearTimeout(t);
  }, [lastAddedIds, fitView]);
  return null;
}

function CanvasInner() {
  const nodes = useMapStore((s) => s.nodes);
  const edges = useMapStore((s) => s.edges);
  const selectedNodeId = useMapStore((s) => s.selectedNodeId);
  const lastAddedIds = useMapStore((s) => s.lastAddedIds);
  const animatingLayout = useMapStore((s) => s.animatingLayout);
  const selectNode = useMapStore((s) => s.selectNode);
  const setPanelTab = useMapStore((s) => s.setPanelTab);
  const setNodePosition = useMapStore((s) => s.setNodePosition);
  const applyPatch = useMapStore((s) => s.applyPatch);
  const setScope = useChatStore((s) => s.setScope);

  // Focus + context: nó selecionado + vizinhos de 1 salto ficam nítidos
  const highlighted = useMemo(() => {
    if (!selectedNodeId) return null;
    const set = new Set([selectedNodeId]);
    for (const e of edges) {
      if (e.source === selectedNodeId) set.add(e.target);
      if (e.target === selectedNodeId) set.add(e.source);
    }
    return set;
  }, [selectedNodeId, edges]);

  const rfNodes = useMemo<ConceptFlowNode[]>(() => {
    const entryOrder = new Map(lastAddedIds.map((id, i) => [id, i]));
    return nodes.map((node) => ({
      id: node.id,
      type: 'concept' as const,
      position: node.position ?? { x: 0, y: 0 },
      selected: node.id === selectedNodeId,
      data: {
        node,
        dimmed: highlighted !== null && !highlighted.has(node.id),
        entryDelay: (entryOrder.get(node.id) ?? 0) * 120,
      },
    }));
  }, [nodes, selectedNodeId, highlighted, lastAddedIds]);

  const rfEdges = useMemo<ConceptFlowEdge[]>(
    () =>
      edges.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        type: 'concept' as const,
        data: {
          kind: edge.kind,
          label: edge.label,
          dimmed: highlighted !== null && !(highlighted.has(edge.source) && highlighted.has(edge.target)),
        },
      })),
    [edges, highlighted],
  );

  const onNodesChange = (changes: NodeChange<ConceptFlowNode>[]) => {
    for (const change of changes) {
      if (change.type === 'position' && change.position) {
        setNodePosition(change.id, change.position);
      }
    }
  };

  const onConnect = (connection: Connection) => {
    if (!connection.source || !connection.target) return;
    applyPatch(
      [{ op: 'add_edge', source: connection.source, target: connection.target, kind: 'crosslink' }],
      'user',
    );
  };

  return (
    <div className={`h-full w-full ${animatingLayout ? 'layout-animating' : ''}`}>
      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onConnect={onConnect}
        onNodeClick={(_, node) => selectNode(node.id)}
        onNodeDoubleClick={(_, node) => {
          selectNode(node.id);
          setScope(node.id);
          setPanelTab('chat');
        }}
        onPaneClick={() => selectNode(null)}
        fitView
        minZoom={0.15}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
        deleteKeyCode={null}
      >
        <Background variant={BackgroundVariant.Dots} gap={24} size={1.5} color="var(--border-color)" />
        <Controls showInteractive={false} />
        <MiniMap
          pannable
          zoomable
          nodeColor={(n) => STATUS_COLOR[(n as ConceptFlowNode).data.node.status]}
          maskColor="color-mix(in srgb, var(--bg-canvas) 75%, transparent)"
          style={{ backgroundColor: 'var(--bg-surface)' }}
        />
        <FitNewNodes />
      </ReactFlow>
    </div>
  );
}

export function MapCanvas() {
  return (
    <ReactFlowProvider>
      <CanvasInner />
    </ReactFlowProvider>
  );
}
