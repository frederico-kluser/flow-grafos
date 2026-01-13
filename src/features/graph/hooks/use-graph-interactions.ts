
import React, { useState, useRef, useCallback } from 'react';
import { Position, ViewportTransform } from '../../../shared/types/common';
import { NodeData, ConnectionDraft, SelectionBox } from '../types';
import { screenToWorld, snapToGrid } from '../../../shared/utils/geometry';

interface UseGraphInteractionsProps {
  transform: ViewportTransform;
  pan: (dx: number, dy: number) => void;
  zoom: (delta: number, center?: Position) => void;
  updateNodes: (updater: (nodes: NodeData[]) => NodeData[]) => void;
  nodes: NodeData[];
  onDragStart?: () => void;
  onDragEnd?: () => void;
}

export const useGraphInteractions = ({ 
  transform, pan, zoom, updateNodes, nodes, onDragStart, onDragEnd 
}: UseGraphInteractionsProps) => {
  
  // --- States ---
  const [isPanning, setIsPanning] = useState(false);
  const [isSelecting, setIsSelecting] = useState(false);
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [connectionDraft, setConnectionDraft] = useState<ConnectionDraft | null>(null);
  const [selectedNodeIds, setSelectedNodeIds] = useState<Set<string>>(new Set());
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [selectionBox, setSelectionBox] = useState<SelectionBox | null>(null);

  // --- Refs for Calculation ---
  const lastMousePosRef = useRef<Position>({ x: 0, y: 0 });
  const startMousePosRef = useRef<Position>({ x: 0, y: 0 }); // Absolute start of drag (Screen)
  const nodeStartPositionsRef = useRef<Map<string, Position>>(new Map()); // Snapshot of node positions at drag start
  const hasMovedRef = useRef(false);

  // --- Touch Logic Refs ---
  const lastTouchDistance = useRef<number | null>(null);
  const lastTouchCenter = useRef<Position | null>(null);

  // --- MOUSE HANDLERS ---

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    // 0 = Left Click only
    if (e.button !== 0) return;

    // Shift + Click on Canvas = Start Area Selection
    if (e.shiftKey) {
        setIsSelecting(true);
        const worldPos = screenToWorld({ x: e.clientX, y: e.clientY }, transform);
        setSelectionBox({
            startX: worldPos.x,
            startY: worldPos.y,
            currentX: worldPos.x,
            currentY: worldPos.y
        });
        
        // Clear previous selection if just starting a new box selection
        // (UX Choice: Click canvas clears selection usually)
        setSelectedNodeIds(new Set());
        setSelectedEdgeId(null);
    } 
    // Normal Click on Canvas = Pan
    else {
        setIsPanning(true);
        setSelectedNodeIds(new Set());
        setSelectedEdgeId(null);
        setConnectionDraft(null);
    }

    lastMousePosRef.current = { x: e.clientX, y: e.clientY };
  }, [transform]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const currentMouse = { x: e.clientX, y: e.clientY };
    const dx = currentMouse.x - lastMousePosRef.current.x;
    const dy = currentMouse.y - lastMousePosRef.current.y;
    lastMousePosRef.current = currentMouse;

    if (isPanning) {
      pan(dx, dy);
    } 
    else if (isSelecting && selectionBox) {
      // --- AREA SELECTION ---
      const worldPos = screenToWorld(currentMouse, transform);
      
      setSelectionBox(prev => prev ? { ...prev, currentX: worldPos.x, currentY: worldPos.y } : null);

      // Normalize Box
      const x1 = Math.min(selectionBox.startX, worldPos.x);
      const y1 = Math.min(selectionBox.startY, worldPos.y);
      const x2 = Math.max(selectionBox.startX, worldPos.x);
      const y2 = Math.max(selectionBox.startY, worldPos.y);

      const newSelection = new Set<string>();
      
      // Check intersection
      nodes.forEach(node => {
          const nodeRight = node.position.x + node.width;
          const nodeBottom = node.position.y + node.height;
          
          // AABB Intersection
          const isInside = 
              node.position.x < x2 && 
              nodeRight > x1 && 
              node.position.y < y2 && 
              nodeBottom > y1;

          if (isInside) newSelection.add(node.id);
      });
      setSelectedNodeIds(newSelection);
    }
    else if (draggingNodeId) {
      // --- NODE DRAGGING (ABSOLUTE DELTA) ---
      hasMovedRef.current = true;
      
      // Calculate total delta from start (Screen Space)
      const totalDxScreen = currentMouse.x - startMousePosRef.current.x;
      const totalDyScreen = currentMouse.y - startMousePosRef.current.y;

      // Convert total delta to World Space
      const worldDx = totalDxScreen / transform.zoom;
      const worldDy = totalDyScreen / transform.zoom;

      updateNodes(prev => prev.map(n => {
        // Only move selected nodes
        if (selectedNodeIds.has(n.id)) {
            const startPos = nodeStartPositionsRef.current.get(n.id);
            if (startPos) {
                return {
                    ...n,
                    position: {
                        x: startPos.x + worldDx,
                        y: startPos.y + worldDy
                    }
                };
            }
        }
        return n;
      }));
    } 
    else if (connectionDraft) {
      const worldPos = screenToWorld(currentMouse, transform);
      setConnectionDraft(prev => prev ? { ...prev, currentPosition: worldPos } : null);
    }
  }, [isPanning, isSelecting, draggingNodeId, connectionDraft, transform, pan, updateNodes, nodes, selectionBox, selectedNodeIds]);

  const handleMouseUp = useCallback((e?: React.MouseEvent) => {
    setIsPanning(false);
    setIsSelecting(false);
    setSelectionBox(null);

    if (draggingNodeId) {
      // Snap to Grid on Release
      updateNodes(prev => prev.map(n => {
        if (selectedNodeIds.has(n.id)) {
            return { 
                ...n, 
                position: { 
                    x: snapToGrid(n.position.x), 
                    y: snapToGrid(n.position.y) 
                } 
            };
        }
        return n;
      }));
      
      // Save History if actual movement occurred
      if (hasMovedRef.current && onDragEnd) {
          onDragEnd();
      }
      
      setDraggingNodeId(null);
      nodeStartPositionsRef.current.clear();
      hasMovedRef.current = false;
    }
    
    if (connectionDraft) {
      if (!e) setConnectionDraft(null); // Clear if mouse leaves window
    }
  }, [draggingNodeId, updateNodes, connectionDraft, selectedNodeIds, onDragEnd]);

  // --- TOUCH HANDLERS ---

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
      const touch = e.touches[0];
      lastMousePosRef.current = { x: touch.clientX, y: touch.clientY };
      if (!draggingNodeId) setIsPanning(true);
    } else if (e.touches.length === 2) {
      setIsPanning(false);
      lastTouchDistance.current = getTouchDistance(e.touches);
      lastTouchCenter.current = getTouchCenter(e.touches);
    }
  }, [draggingNodeId]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 1 && (isPanning || draggingNodeId)) {
      const touch = e.touches[0];
      const dx = touch.clientX - lastMousePosRef.current.x;
      const dy = touch.clientY - lastMousePosRef.current.y;
      lastMousePosRef.current = { x: touch.clientX, y: touch.clientY };

      if (draggingNodeId) {
        hasMovedRef.current = true;
        updateNodes(prev => prev.map(n => 
          n.id === draggingNodeId 
            ? { ...n, position: { x: n.position.x + dx / transform.zoom, y: n.position.y + dy / transform.zoom } } 
            : n
        ));
      } else if (isPanning) pan(dx, dy);
    } else if (e.touches.length === 2) {
      const dist = getTouchDistance(e.touches);
      const center = getTouchCenter(e.touches);

      if (lastTouchDistance.current && lastTouchCenter.current) {
        const distDelta = dist - lastTouchDistance.current;
        const zoomFactor = distDelta * 0.005;
        const dx = center.x - lastTouchCenter.current.x;
        const dy = center.y - lastTouchCenter.current.y;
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
    handleMouseUp();
  }, [handleMouseUp]);

  /**
   * Initializes Node Dragging.
   * Handles Multi-selection logic and snapshotting.
   */
  const startNodeDrag = useCallback((e: React.MouseEvent | React.TouchEvent, id: string) => {
    e.stopPropagation();
    
    // Save history state BEFORE drag starts
    if (onDragStart) onDragStart();
    hasMovedRef.current = false;

    // Get client coordinates
    let clientX, clientY;
    if ('touches' in e) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
    } else {
        clientX = (e as React.MouseEvent).clientX;
        clientY = (e as React.MouseEvent).clientY;
    }
    
    // Initialize Drag Logic
    startMousePosRef.current = { x: clientX, y: clientY };
    lastMousePosRef.current = { x: clientX, y: clientY };
    setDraggingNodeId(id);

    // --- Selection Logic ---
    let newSelectedIds = new Set(selectedNodeIds);
    const isShift = 'shiftKey' in e && e.shiftKey;

    if (isShift) {
        // Shift Click: Toggle selection
        if (newSelectedIds.has(id)) {
            newSelectedIds.delete(id);
        } else {
            newSelectedIds.add(id);
        }
    } else {
        // Normal Click:
        // If node is NOT in current selection, select ONLY this node
        if (!newSelectedIds.has(id)) {
            newSelectedIds = new Set([id]);
        }
        // If node IS in selection, keep selection as is (allows moving the group)
    }
    
    setSelectedNodeIds(newSelectedIds);

    // --- Snapshot Positions for Drift-Free Dragging ---
    nodeStartPositionsRef.current.clear();
    nodes.forEach(n => {
        if (newSelectedIds.has(n.id)) {
            nodeStartPositionsRef.current.set(n.id, { ...n.position });
        }
    });

  }, [selectedNodeIds, nodes, onDragStart]);

  return {
    isPanning,
    isSelecting,
    draggingNodeId,
    connectionDraft,
    selectedNodeIds,
    selectedEdgeId,
    selectionBox, 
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
