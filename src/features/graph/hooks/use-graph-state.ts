import { useState, useCallback } from 'react';
import { NodeData, EdgeData, ConnectionDraft, FlowProject, HandleSide } from '../types';
import { generateId } from '../../../shared/utils/id-generator';

const INITIAL_NODES: NodeData[] = [
  { id: '1', type: 'trigger', label: 'Start Trigger', position: { x: 100, y: 300 }, width: 256, height: 140, inputs: 0, outputs: 1 },
  { id: '2', type: 'action', label: 'Process Data', position: { x: 500, y: 200 }, width: 256, height: 140, inputs: 1, outputs: 1 },
  { id: '3', type: 'condition', label: 'Check Status', position: { x: 900, y: 300 }, width: 256, height: 140, inputs: 1, outputs: 2 },
];

const INITIAL_EDGES: EdgeData[] = [
  { id: 'e1', source: '1', sourceHandle: 0, target: '2', targetHandle: 0 },
];

interface HistoryState {
  nodes: NodeData[];
  edges: EdgeData[];
}

export const useGraphState = () => {
  const [nodes, setNodes] = useState<NodeData[]>(INITIAL_NODES);
  const [edges, setEdges] = useState<EdgeData[]>(INITIAL_EDGES);

  const [past, setPast] = useState<HistoryState[]>([]);
  const [future, setFuture] = useState<HistoryState[]>([]);

  const canUndo = past.length > 0;
  const canRedo = future.length > 0;

  const takeSnapshot = useCallback(() => {
    setPast((prev) => [...prev, { nodes, edges }]);
    setFuture([]);
  }, [nodes, edges]);

  const pushSnapshot = useCallback((snapshot: HistoryState) => {
    setPast((prev) => [...prev, snapshot]);
    setFuture([]);
  }, []);

  const undo = useCallback(() => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    const newPast = past.slice(0, past.length - 1);
    setPast(newPast);
    setFuture((prev) => [{ nodes, edges }, ...prev]);
    setNodes(previous.nodes);
    setEdges(previous.edges);
  }, [past, nodes, edges]);

  const redo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    const newFuture = future.slice(1);
    setPast((prev) => [...prev, { nodes, edges }]);
    setFuture(newFuture);
    setNodes(next.nodes);
    setEdges(next.edges);
  }, [future, nodes, edges]);

  const loadGraph = useCallback((project: FlowProject) => {
    setNodes(project.nodes);
    setEdges(project.edges);
    setPast([]);
    setFuture([]);
  }, []);

  const addNode = useCallback((node: NodeData) => {
    takeSnapshot();
    setNodes((prev) => [...prev, node]);
  }, [takeSnapshot]);

  const removeNodes = useCallback((nodeIds: string[]) => {
    if (nodeIds.length === 0) return;
    takeSnapshot();
    setNodes((prev) => prev.filter((n) => !nodeIds.includes(n.id)));
    setEdges((prev) => prev.filter((e) => !nodeIds.includes(e.source) && !nodeIds.includes(e.target)));
  }, [takeSnapshot]);

  const updateNodes = useCallback((updater: (nodes: NodeData[]) => NodeData[]) => {
    setNodes(updater);
  }, []);

  const updateNodeData = useCallback((id: string, updates: Partial<NodeData>) => {
    takeSnapshot();
    setNodes((prev) => prev.map(n => n.id === id ? { ...n, ...updates } : n));
  }, [takeSnapshot]);

  const updateEdgeData = useCallback((id: string, updates: Partial<EdgeData>) => {
    takeSnapshot();
    setEdges((prev) => prev.map(e => e.id === id ? { ...e, ...updates } : e));
  }, [takeSnapshot]);

  const addEdge = useCallback((draft: ConnectionDraft | Partial<EdgeData>, targetNodeId: string, targetHandleIndex: number) => {
    const isDraft = 'sourceNodeId' in draft;
    
    const sourceId = isDraft ? (draft as ConnectionDraft).sourceNodeId : (draft as EdgeData).source;
    const sourceIdx = isDraft ? (draft as ConnectionDraft).sourceHandleIndex : (draft as EdgeData).sourceHandle;
    const sourceSide = isDraft ? (draft as ConnectionDraft).sourceSide : (draft as EdgeData).sourceHandleSide;
    const targetSide = isDraft ? undefined : (draft as EdgeData).targetHandleSide;

    if (sourceId === targetNodeId || !sourceId) return;

    const newEdge: EdgeData = {
      id: generateId(),
      source: sourceId,
      sourceHandle: sourceIdx ?? 0,
      sourceHandleSide: sourceSide as HandleSide,
      target: targetNodeId,
      targetHandle: targetHandleIndex,
      targetHandleSide: targetSide as HandleSide
    };

    let edgeAdded = false;
    setEdges((prev) => {
      const exists = prev.some(e => 
        e.source === newEdge.source && e.target === newEdge.target &&
        e.sourceHandle === newEdge.sourceHandle && e.targetHandle === newEdge.targetHandle
      );
      if (exists) return prev;
      edgeAdded = true;
      return [...prev, newEdge];
    });

    if (edgeAdded) takeSnapshot();
  }, [takeSnapshot]);

  const removeEdge = useCallback((edgeId: string) => {
    takeSnapshot();
    setEdges((prev) => prev.filter((e) => e.id !== edgeId));
  }, [takeSnapshot]);

  return { 
    nodes, edges, addNode, removeNodes, updateNodes, updateNodeData, updateEdgeData,
    addEdge, removeEdge, loadGraph, undo, redo, pushSnapshot, canUndo, canRedo 
  };
};