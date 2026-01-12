import React, { useState, useRef, useCallback } from 'react';
import { Position, ViewportTransform } from '../../../shared/types/common';
import { NodeData, ConnectionDraft } from '../types';
import { screenToWorld, snapToGrid } from '../../../shared/utils/geometry';

interface UseGraphInteractionsProps {
  transform: ViewportTransform;
  pan: (dx: number, dy: number) => void;
  updateNodes: (updater: (nodes: NodeData[]) => NodeData[]) => void;
  nodes: NodeData[];
}

/**
 * Hook handling Mouse Interaction logic (Pan, Drag Node, Move Connection Draft).
 */
export const useGraphInteractions = ({ transform, pan, updateNodes, nodes }: UseGraphInteractionsProps) => {
  const [isPanning, setIsPanning] = useState(false);
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [connectionDraft, setConnectionDraft] = useState<ConnectionDraft | null>(null);
  const [selectedNodeIds, setSelectedNodeIds] = useState<Set<string>>(new Set());
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  const lastMousePosRef = useRef<Position>({ x: 0, y: 0 });
  
  // Helper to detect if a node actually moved (for Undo history)
  const dragStartPosRef = useRef<Position | null>(null);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button === 0) { // Left Click
      setIsPanning(true);
      lastMousePosRef.current = { x: e.clientX, y: e.clientY };
      // Clear selections on canvas click
      setSelectedNodeIds(new Set());
      setSelectedEdgeId(null);
      setConnectionDraft(null);
    }
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const dx = e.clientX - lastMousePosRef.current.x;
    const dy = e.clientY - lastMousePosRef.current.y;
    lastMousePosRef.current = { x: e.clientX, y: e.clientY };

    if (isPanning) {
      pan(dx, dy);
    } else if (draggingNodeId) {
      updateNodes(prev => prev.map(n => 
        n.id === draggingNodeId 
          ? { ...n, position: { x: n.position.x + dx / transform.zoom, y: n.position.y + dy / transform.zoom } } 
          : n
      ));
    } else if (connectionDraft) {
      const worldPos = screenToWorld({ x: e.clientX, y: e.clientY }, transform);
      setConnectionDraft(prev => prev ? { ...prev, currentPosition: worldPos } : null);
    }
  }, [isPanning, draggingNodeId, connectionDraft, transform, pan, updateNodes]);

  const handleMouseUp = useCallback((onNodeDrop?: (id: string, startPos: Position, endPos: Position) => void) => {
    setIsPanning(false);

    if (draggingNodeId) {
      // Snap to grid on drop
      let currentNode: NodeData | undefined;
      updateNodes(prev => prev.map(n => {
        if (n.id === draggingNodeId) {
          currentNode = n;
          return { ...n, position: { x: snapToGrid(n.position.x), y: snapToGrid(n.position.y) } };
        }
        return n;
      }));
      
      // Trigger history snapshot if moved
      if (currentNode && dragStartPosRef.current && onNodeDrop) {
         onNodeDrop(draggingNodeId, dragStartPosRef.current, currentNode.position);
      }
    }

    setDraggingNodeId(null);
    dragStartPosRef.current = null;
    
    // Cancel draft if dropped on canvas
    if (connectionDraft) {
      setConnectionDraft(null);
    }
  }, [draggingNodeId, updateNodes, connectionDraft]);

  const startNodeDrag = useCallback((e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setDraggingNodeId(id);
    const node = nodes.find(n => n.id === id);
    if(node) dragStartPosRef.current = { ...node.position };
    
    lastMousePosRef.current = { x: e.clientX, y: e.clientY };
    setSelectedNodeIds(new Set([id]));
  }, [nodes]);

  return {
    isPanning,
    draggingNodeId,
    connectionDraft,
    selectedNodeIds,
    selectedEdgeId,
    setSelectedEdgeId,
    setSelectedNodeIds,
    setConnectionDraft,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    startNodeDrag
  };
};