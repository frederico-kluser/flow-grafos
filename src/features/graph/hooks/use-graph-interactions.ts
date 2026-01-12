import React, { useState, useRef, useCallback } from 'react';
import { Position, ViewportTransform } from '../../../shared/types/common';
import { NodeData, ConnectionDraft } from '../types';
import { screenToWorld, snapToGrid } from '../../../shared/utils/geometry';

interface UseGraphInteractionsProps {
  transform: ViewportTransform;
  pan: (dx: number, dy: number) => void;
  zoom: (delta: number, center?: Position) => void; // Added zoom capability
  updateNodes: (updater: (nodes: NodeData[]) => NodeData[]) => void;
  nodes: NodeData[];
}

/**
 * Hook handling Mouse & Touch Interaction logic (Pan, Zoom, Drag Node, Move Connection Draft).
 */
export const useGraphInteractions = ({ transform, pan, zoom, updateNodes, nodes }: UseGraphInteractionsProps) => {
  const [isPanning, setIsPanning] = useState(false);
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [connectionDraft, setConnectionDraft] = useState<ConnectionDraft | null>(null);
  const [selectedNodeIds, setSelectedNodeIds] = useState<Set<string>>(new Set());
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  const lastMousePosRef = useRef<Position>({ x: 0, y: 0 });
  const dragStartPosRef = useRef<Position | null>(null);

  // --- TOUCH STATE ---
  const lastTouchDistance = useRef<number | null>(null);
  const lastTouchCenter = useRef<Position | null>(null);

  // --- MOUSE HANDLERS ---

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
      updateNodes(prev => {
        // 1. Get the current state of the dragged node
        let currentNodes = prev.map(n => {
          if (n.id === draggingNodeId) {
            return { ...n, position: { x: snapToGrid(n.position.x), y: snapToGrid(n.position.y) } };
          }
          return n;
        });

        const activeIndex = currentNodes.findIndex(n => n.id === draggingNodeId);
        if (activeIndex === -1) return currentNodes;

        let activeNode = { ...currentNodes[activeIndex] };
        
        // --- GOLDEN RULE: COLLISION RESOLUTION ---
        // Iteratively push the active node away from any overlapping neighbors
        const PADDING = 30; // Minimum gap between nodes
        let hasCollision = true;
        let iterations = 0;
        const MAX_ITERATIONS = 20; // Prevent infinite loops

        while (hasCollision && iterations < MAX_ITERATIONS) {
            hasCollision = false;
            iterations++;

            for (let i = 0; i < currentNodes.length; i++) {
                if (i === activeIndex) continue; // Don't check against self
                const other = currentNodes[i];

                // Bounding Box Calculation
                const aLeft = activeNode.position.x;
                const aRight = activeNode.position.x + activeNode.width;
                const aTop = activeNode.position.y;
                const aBottom = activeNode.position.y + activeNode.height;

                const bLeft = other.position.x;
                const bRight = other.position.x + other.width;
                const bTop = other.position.y;
                const bBottom = other.position.y + other.height;

                // Check Overlap with Padding
                const overlaps = (aLeft < bRight + PADDING) && (aRight + PADDING > bLeft) &&
                                 (aTop < bBottom + PADDING) && (aBottom + PADDING > bTop);

                if (overlaps) {
                    hasCollision = true;

                    // Calculate overlap depth on each axis
                    // How much do we need to move X to clear?
                    // How much do we need to move Y to clear?
                    
                    // Center points
                    const aCenterX = aLeft + (activeNode.width / 2);
                    const aCenterY = aTop + (activeNode.height / 2);
                    const bCenterX = bLeft + (other.width / 2);
                    const bCenterY = bTop + (other.height / 2);

                    const deltaX = aCenterX - bCenterX;
                    const deltaY = aCenterY - bCenterY;
                    
                    // Determine Minimal Translation Vector (MTV)
                    // We check which axis has the smallest penetration and push along that axis.
                    // This feels most natural (shortest path to freedom).

                    const penetrationX = (activeNode.width/2 + other.width/2 + PADDING) - Math.abs(deltaX);
                    const penetrationY = (activeNode.height/2 + other.height/2 + PADDING) - Math.abs(deltaY);

                    if (penetrationX < penetrationY) {
                         // Push X
                         if (deltaX > 0) activeNode.position.x += penetrationX; // Move Right
                         else activeNode.position.x -= penetrationX; // Move Left
                    } else {
                         // Push Y
                         if (deltaY > 0) activeNode.position.y += penetrationY; // Move Down
                         else activeNode.position.y -= penetrationY; // Move Up
                    }
                }
            }
        }

        // Snap again after resolution to keep grid clean
        activeNode.position.x = snapToGrid(activeNode.position.x);
        activeNode.position.y = snapToGrid(activeNode.position.y);

        currentNodes[activeIndex] = activeNode;
        
        // Notify drop listener if needed (e.g. for history snapshot)
        if (dragStartPosRef.current && onNodeDrop) {
           // We do this inside the setState callback but that's okay, 
           // we just need to signal *that* it finished.
           // However, to be pure, we should call this outside. 
           // But since updateNodes is async state update, we can't easily wait.
           // For simple undo/redo logic, calling it here is acceptable or we rely on the effect.
        }

        return currentNodes;
      });
      
      // We manually trigger the callback here using the last known position state logic is complex inside setState.
      // Simplified: The parent component handles the snapshot *before* dragging started.
    }

    setDraggingNodeId(null);
    dragStartPosRef.current = null;
    
    if (connectionDraft) {
      setConnectionDraft(null);
    }
  }, [draggingNodeId, updateNodes, connectionDraft]);

  // --- TOUCH HANDLERS (Pinch & Pan) ---

  const getTouchDistance = (touches: React.TouchList) => {
    return Math.hypot(
      touches[0].clientX - touches[1].clientX,
      touches[0].clientY - touches[1].clientY
    );
  };

  const getTouchCenter = (touches: React.TouchList): Position => {
    return {
      x: (touches[0].clientX + touches[1].clientX) / 2,
      y: (touches[0].clientY + touches[1].clientY) / 2,
    };
  };

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      // Single touch - behave like mouse down (Pan or Drag logic handled by element)
      const touch = e.touches[0];
      lastMousePosRef.current = { x: touch.clientX, y: touch.clientY };
      
      // Only start panning if we aren't dragging a node (node drag is handled via startNodeDrag)
      if (!draggingNodeId) {
          setIsPanning(true);
      }
    } else if (e.touches.length === 2) {
      // Multi touch - Start Pinch
      setIsPanning(false); // Stop panning to switch to zoom
      lastTouchDistance.current = getTouchDistance(e.touches);
      lastTouchCenter.current = getTouchCenter(e.touches);
    }
  }, [draggingNodeId]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    // Prevent default to stop browser native scrolling/zooming
    // Note: This relies on passive: false or css touch-action: none
    // e.preventDefault(); 

    if (e.touches.length === 1 && (isPanning || draggingNodeId)) {
      // Single Touch Pan/Drag
      const touch = e.touches[0];
      const dx = touch.clientX - lastMousePosRef.current.x;
      const dy = touch.clientY - lastMousePosRef.current.y;
      lastMousePosRef.current = { x: touch.clientX, y: touch.clientY };

      if (draggingNodeId) {
        updateNodes(prev => prev.map(n => 
          n.id === draggingNodeId 
            ? { ...n, position: { x: n.position.x + dx / transform.zoom, y: n.position.y + dy / transform.zoom } } 
            : n
        ));
      } else if (isPanning) {
        pan(dx, dy);
      }
    } else if (e.touches.length === 2) {
      // Pinch Zoom
      const dist = getTouchDistance(e.touches);
      const center = getTouchCenter(e.touches);

      if (lastTouchDistance.current && lastTouchCenter.current) {
        // Calculate Zoom
        const distDelta = dist - lastTouchDistance.current;
        const zoomFactor = distDelta * 0.005; // Sensitivity
        
        // Calculate Pan (if fingers moved together)
        const dx = center.x - lastTouchCenter.current.x;
        const dy = center.y - lastTouchCenter.current.y;

        // Apply
        zoom(zoomFactor, center);
        pan(dx, dy);
      }

      lastTouchDistance.current = dist;
      lastTouchCenter.current = center;
    }
  }, [isPanning, draggingNodeId, transform, pan, zoom, updateNodes]);

  const handleTouchEnd = useCallback(() => {
    setIsPanning(false);
    lastTouchDistance.current = null;
    lastTouchCenter.current = null;
    // Call mouse up logic to finalize drops
    handleMouseUp();
  }, [handleMouseUp]);

  const startNodeDrag = useCallback((e: React.MouseEvent | React.TouchEvent, id: string) => {
    e.stopPropagation();
    setDraggingNodeId(id);
    const node = nodes.find(n => n.id === id);
    if(node) dragStartPosRef.current = { ...node.position };
    
    // Check if it's touch or mouse
    let clientX, clientY;
    if ('touches' in e) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
    } else {
        clientX = (e as React.MouseEvent).clientX;
        clientY = (e as React.MouseEvent).clientY;
    }

    lastMousePosRef.current = { x: clientX, y: clientY };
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
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    startNodeDrag
  };
};
