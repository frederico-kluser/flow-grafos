import { useState, useCallback } from 'react';
import { NodeData, EdgeData, ConnectionDraft, FlowProject, HandleSide } from '../types';
import { generateId } from '../../../shared/utils/id-generator';
import { useUndoRedo } from '../../../hooks/useUndoRedo';

const INITIAL_NODES: NodeData[] = [
  { id: '1', type: 'trigger', label: 'Start Trigger', position: { x: 100, y: 300 }, width: 256, height: 140, inputs: 0, outputs: 1 },
  { id: '2', type: 'action', label: 'Process Data', position: { x: 500, y: 200 }, width: 256, height: 140, inputs: 1, outputs: 1 },
];

const INITIAL_EDGES: EdgeData[] = [
  { id: 'e1', source: '1', sourceHandle: 0, target: '2', targetHandle: 0 },
];

/**
 * Manages the core data model (Nodes and Edges) of the graph.
 */
export const useGraphState = () => {
  const [nodes, setNodes] = useState<NodeData[]>(INITIAL_NODES);
  const [edges, setEdges] = useState<EdgeData[]>(INITIAL_EDGES);

  const { takeSnapshot, undo: execUndo, redo: execRedo, clearHistory, canUndo, canRedo } = 
    useUndoRedo({ nodes, edges });

  const performUndo = useCallback(() => {
    const restored = execUndo({ nodes, edges });
    if (restored) {
      setNodes(restored.nodes);
      setEdges(restored.edges);
    }
  }, [execUndo, nodes, edges]);

  const performRedo = useCallback(() => {
    const restored = execRedo({ nodes, edges });
    if (restored) {
      setNodes(restored.nodes);
      setEdges(restored.edges);
    }
  }, [execRedo, nodes, edges]);

  const pushSnapshot = useCallback(() => {
    takeSnapshot({ nodes, edges });
  }, [takeSnapshot, nodes, edges]);

  const addNode = useCallback((node: NodeData) => {
    pushSnapshot();
    setNodes((prev) => [...prev, node]);
  }, [pushSnapshot]);

  const updateNodes = useCallback((updater: (nodes: NodeData[]) => NodeData[]) => {
    setNodes(updater);
  }, []);

  const updateNodeData = useCallback((id: string, updates: Partial<NodeData>) => {
    pushSnapshot();
    setNodes((prev) => prev.map(n => n.id === id ? { ...n, ...updates } : n));
  }, [pushSnapshot]);

  const updateEdgeData = useCallback((id: string, updates: Partial<EdgeData>) => {
    pushSnapshot();
    setEdges((prev) => prev.map(e => e.id === id ? { ...e, ...updates } : e));
  }, [pushSnapshot]);

  // FIX: Added targetSide parameter to ensure Mind Map directionality is saved
  const addEdge = useCallback((
    draft: ConnectionDraft | Partial<EdgeData>, 
    targetId: string, 
    targetIdx: number,
    targetSide?: HandleSide 
  ) => {
    const isDraft = 'sourceNodeId' in draft;
    const sId = isDraft ? (draft as ConnectionDraft).sourceNodeId : (draft as EdgeData).source;
    const sIdx = isDraft ? (draft as ConnectionDraft).sourceHandleIndex : (draft as EdgeData).sourceHandle;
    const sSide = isDraft ? (draft as ConnectionDraft).sourceSide : (draft as EdgeData).sourceHandleSide;
    
    // Use provided targetSide or fall back to draft/edge data
    const tSide = targetSide || (isDraft ? undefined : (draft as EdgeData).targetHandleSide);

    if (sId === targetId || !sId) return;

    const newEdge: EdgeData = {
      id: generateId(),
      source: sId,
      sourceHandle: sIdx ?? 0,
      sourceHandleSide: sSide as HandleSide,
      target: targetId,
      targetHandle: targetIdx,
      targetHandleSide: tSide as HandleSide
    };

    setEdges((prev) => {
      // Prevent duplicates
      if (prev.some(e => 
        e.source === newEdge.source && 
        e.target === newEdge.target && 
        e.sourceHandle === newEdge.sourceHandle && 
        e.targetHandle === newEdge.targetHandle
      )) return prev;
      
      pushSnapshot();
      return [...prev, newEdge];
    });
  }, [pushSnapshot]);

  const removeNodes = useCallback((ids: string[]) => {
    if (ids.length === 0) return;
    pushSnapshot();
    setNodes((prev) => prev.filter((n) => !ids.includes(n.id)));
    setEdges((prev) => prev.filter((e) => !ids.includes(e.source) && !ids.includes(e.target)));
  }, [pushSnapshot]);

  const removeEdge = useCallback((edgeId: string) => {
    pushSnapshot();
    setEdges((prev) => prev.filter((e) => e.id !== edgeId));
  }, [pushSnapshot]);

  const loadGraph = useCallback((project: FlowProject) => {
    setNodes(project.nodes);
    setEdges(project.edges);
    clearHistory();
  }, [clearHistory]);

  return { 
    nodes, edges, addNode, removeNodes, updateNodes, updateNodeData, updateEdgeData,
    addEdge, removeEdge, loadGraph, undo: performUndo, redo: performRedo, pushSnapshot: () => pushSnapshot(), canUndo, canRedo 
  };
};