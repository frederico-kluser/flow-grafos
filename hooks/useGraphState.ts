import { useState, useCallback } from 'react';
import { NodeData, EdgeData, ConnectionDraft, NodeType, FlowProject } from '../types';
import { generateId } from '../utils/generateId';

// Initial nodes can remain hardcoded for demo, or be generated via a factory in the future.
// The types 'trigger', 'action', etc., must match those defined in config/blocks.ts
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

/**
 * Custom hook to manage the state of nodes and edges in the graph, including Undo/Redo history.
 *
 * @returns {Object} Methods and state for graph manipulation.
 */
export const useGraphState = () => {
  const [nodes, setNodes] = useState<NodeData[]>(INITIAL_NODES);
  const [edges, setEdges] = useState<EdgeData[]>(INITIAL_EDGES);

  // History Stacks
  const [past, setPast] = useState<HistoryState[]>([]);
  const [future, setFuture] = useState<HistoryState[]>([]);

  // --- History Management ---

  const canUndo = past.length > 0;
  const canRedo = future.length > 0;

  /**
   * Captures the CURRENT state into the 'past' stack.
   * Call this BEFORE making a change that you want to be undoable.
   */
  const takeSnapshot = useCallback(() => {
    setPast((prev) => [...prev, { nodes, edges }]);
    setFuture([]); // New action clears the redo stack
  }, [nodes, edges]);

  /**
   * Manually pushes a specific state to the history.
   * Useful for interactions like Drag-and-Drop where we want to save the state
   * as it was *before* the drag started, but only *after* the drag finishes.
   */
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

  // --- Graph Manipulations ---

  /**
   * Completely replaces the current graph state with data from a loaded project file.
   * This action clears the history stack.
   */
  const loadGraph = useCallback((project: FlowProject) => {
    setNodes(project.nodes);
    setEdges(project.edges);
    setPast([]);
    setFuture([]);
  }, []);

  /**
   * Adds a new node to the graph. Auto-saves history.
   */
  const addNode = useCallback((node: NodeData) => {
    takeSnapshot();
    setNodes((prev) => [...prev, node]);
  }, [takeSnapshot]);

  /**
   * Removes nodes and any connected edges. Auto-saves history.
   * @param nodeIds Array of node IDs to remove.
   */
  const removeNodes = useCallback((nodeIds: string[]) => {
    if (nodeIds.length === 0) return;
    takeSnapshot();
    
    // 1. Remove the nodes
    setNodes((prev) => prev.filter((n) => !nodeIds.includes(n.id)));

    // 2. Remove any edges connected to these nodes (Cleanup)
    setEdges((prev) => prev.filter((e) => !nodeIds.includes(e.source) && !nodeIds.includes(e.target)));
  }, [takeSnapshot]);

  /**
   * Updates nodes. 
   * NOTE: Does NOT auto-save history to allow smooth dragging.
   * If you need history for an update (like editing text), call takeSnapshot() manually before calling this.
   */
  const updateNodes = useCallback((updater: (nodes: NodeData[]) => NodeData[]) => {
    setNodes(updater);
  }, []);

  /**
   * Updates a specific node's data. Auto-saves history.
   */
  const updateNodeData = useCallback((id: string, updates: Partial<NodeData>) => {
    takeSnapshot();
    setNodes((prev) => prev.map(n => n.id === id ? { ...n, ...updates } : n));
  }, [takeSnapshot]);

  /**
   * Adds a new edge if it doesn't already exist. Auto-saves history.
   * Can accept a Draft object OR a partial EdgeData with explicit sides.
   */
  const addEdge = useCallback((draft: ConnectionDraft | Partial<EdgeData>, targetNodeId: string, targetHandleIndex: number) => {
    const isDraft = 'sourceNodeId' in draft;
    
    const sourceId = isDraft ? (draft as ConnectionDraft).sourceNodeId : (draft as EdgeData).source;
    const sourceIdx = isDraft ? (draft as ConnectionDraft).sourceHandleIndex : (draft as EdgeData).sourceHandle;
    // Capture side for MindMaps
    const sourceSide = isDraft ? (draft as ConnectionDraft).sourceSide : (draft as EdgeData).sourceHandleSide;
    const targetSide = isDraft ? undefined : (draft as EdgeData).targetHandleSide;

    if (sourceId === targetNodeId) return;

    const newEdge: EdgeData = {
      id: generateId(),
      source: sourceId!,
      sourceHandle: sourceIdx,
      sourceHandleSide: sourceSide,
      target: targetNodeId,
      targetHandle: targetHandleIndex,
      targetHandleSide: targetSide // Save if provided
    };

    let edgeAdded = false;

    setEdges((prev) => {
      const exists = prev.some(
        (e) =>
          e.source === newEdge.source &&
          e.target === newEdge.target &&
          e.sourceHandle === newEdge.sourceHandle &&
          e.targetHandle === newEdge.targetHandle
      );
      if (exists) return prev;
      
      edgeAdded = true;
      return [...prev, newEdge];
    });

    if (true) {
       takeSnapshot(); 
    }

  }, [takeSnapshot]);

  /**
   * Removes an edge by ID. Auto-saves history.
   */
  const removeEdge = useCallback((edgeId: string) => {
    takeSnapshot();
    setEdges((prev) => prev.filter((e) => e.id !== edgeId));
  }, [takeSnapshot]);

  return { 
    nodes, 
    edges, 
    addNode,
    removeNodes,
    updateNodes, 
    updateNodeData,
    addEdge, 
    removeEdge,
    loadGraph, // Exported for use in Editor
    // History
    undo,
    redo,
    takeSnapshot,
    pushSnapshot,
    canUndo,
    canRedo
  };
};