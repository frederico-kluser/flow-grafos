
import { useState, useCallback } from 'react';
import { NodeData, EdgeData, ConnectionDraft, FlowProject, HandleSide } from '../types';
import { generateId } from '../../../shared/utils/id-generator';
import { useUndoRedo } from '../../../hooks/useUndoRedo';

// Start empty. Initialization logic in GraphEditor will handle creating the centered root node.
const INITIAL_NODES: NodeData[] = [];

const INITIAL_EDGES: EdgeData[] = [];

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

  const pushSnapshot = useCallback((manualState?: { nodes: NodeData[], edges: EdgeData[] }) => {
    takeSnapshot(manualState || { nodes, edges });
  }, [takeSnapshot, nodes, edges]);

  const addNode = useCallback((node: NodeData) => {
    pushSnapshot();
    setNodes((prev) => [...prev, node]);
  }, [pushSnapshot]);

  const updateNodes = useCallback((updater: (nodes: NodeData[]) => NodeData[]) => {
    setNodes(updater);
  }, []);

  const updateNodeData = useCallback((id: string, updates: Partial<NodeData>, skipHistory = false) => {
    if (!skipHistory) {
        pushSnapshot();
    }
    
    setNodes((prevNodes) => {
       // Logic: If color changed, find all outgoing edges and update their color too
       let updatedNodes = prevNodes.map(n => n.id === id ? { ...n, ...updates } : n);
       return updatedNodes;
    });

    if (updates.color) {
      setEdges((prevEdges) => 
        prevEdges.map(e => 
          e.source === id 
            ? { ...e, color: updates.color } 
            : e
        )
      );
    }

  }, [pushSnapshot]);

  const updateEdgeData = useCallback((id: string, updates: Partial<EdgeData>) => {
    pushSnapshot();
    setEdges((prev) => prev.map(e => e.id === id ? { ...e, ...updates } : e));
  }, [pushSnapshot]);

  const toggleEdgeCollapse = useCallback((edgeId: string) => {
    pushSnapshot(); 
    setEdges(prev => prev.map(e => 
      e.id === edgeId ? { ...e, collapsed: !e.collapsed } : e
    ));
  }, [pushSnapshot]);

  // New: Bulk set graph data with history snapshot
  const setGraph = useCallback((newNodes: NodeData[], newEdges: EdgeData[]) => {
    pushSnapshot();
    setNodes(newNodes);
    setEdges(newEdges);
  }, [pushSnapshot]);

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
    
    // Find source node to inherit color
    const sourceNode = nodes.find(n => n.id === sId);
    // Use node color, or fallback to block definition color if possible (here we only have instance)
    const inheritedColor = sourceNode?.color;

    const newEdge: EdgeData = {
      id: generateId(),
      source: sId,
      sourceHandle: sIdx ?? 0,
      sourceHandleSide: sSide as HandleSide,
      target: targetId,
      targetHandle: targetIdx,
      targetHandleSide: tSide as HandleSide,
      color: inheritedColor, // Inherit color
      collapsed: false
    };

    setEdges((prev) => {
      // Prevent duplicates
      if (prev.some(e => 
        e.source === newEdge.source && 
        e.target === newEdge.target && 
        e.sourceHandle === newEdge.sourceHandle && 
        e.targetHandle === newEdge.targetHandle
      )) return prev;
      
      return [...prev, newEdge];
    });
    
    // Snapshot should be taken for the new edge
    pushSnapshot();

  }, [pushSnapshot, nodes]);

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
    nodes, edges, setEdges, addNode, removeNodes, updateNodes, updateNodeData, updateEdgeData, toggleEdgeCollapse, setGraph,
    addEdge, removeEdge, loadGraph, undo: performUndo, redo: performRedo, pushSnapshot, canUndo, canRedo
  };
};
