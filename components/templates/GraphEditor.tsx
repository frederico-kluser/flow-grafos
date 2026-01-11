import React, { useRef, useState, useCallback, useEffect } from 'react';

// Hooks
import { useGraphState } from '../../hooks/useGraphState';
import { useViewport } from '../../hooks/useViewport';
import { useTheme } from '../../hooks/useTheme';
import { useGraphValidation } from '../../hooks/useGraphValidation';

// Utils
import { screenToWorld } from '../../utils/screenToWorld';
import { snapToGrid } from '../../utils/snapToGrid';
import { generateId } from '../../utils/generateId';
import { BLOCK_REGISTRY } from '../../config/blocks';
import { getHandlePosition } from '../../utils/calculations/getHandlePosition';
import { validateFlowProject } from '../../utils/validation';

// Types
import { Position, ConnectionDraft, NodeData, NodeType, EdgeData, FlowProject } from '../../types';

// Components
import { BackgroundGrid } from '../BackgroundGrid';
import { GraphNode } from '../organisms/GraphNode';
import { Edge } from '../molecules/Edge';
import { ContextMenu } from '../organisms/ContextMenu';
import { EditNodeModal } from '../organisms/EditNodeModal';
import { GraphToolbar } from '../molecules/GraphToolbar';
import { GraphControls } from '../molecules/GraphControls';

/**
 * The main editor layout component.
 * Orchestrates state, interactions, and rendering of the node graph.
 * Refactored to follow Atomic Design by composing Molecules.
 */
export const GraphEditor: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  // --- Global State Hooks ---
  const { 
    nodes, edges, updateNodes, updateNodeData, addEdge, removeEdge,
    removeNodes, addNode: addNodeState, loadGraph, undo, redo,
    pushSnapshot, canUndo, canRedo
  } = useGraphState();

  const { transform, pan, zoom, reset, setTransform } = useViewport();
  const { isDark, toggleTheme } = useTheme();
  
  // Local Preference State
  const [customBgColor, setCustomBgColor] = useState<string | null>(null);

  // New Validation Hook
  const { isValid: canRunSimulation, validationErrors, invalidNodeIds } = useGraphValidation(nodes, edges);

  // --- Local Interaction State ---
  const [selectedNodeIds, setSelectedNodeIds] = useState<Set<string>>(new Set());
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  
  const [isPanning, setIsPanning] = useState(false);
  const [isDraggingNode, setIsDraggingNode] = useState<string | null>(null);
  const [connectionDraft, setConnectionDraft] = useState<ConnectionDraft | null>(null);
  const [lastMousePos, setLastMousePos] = useState<Position>({ x: 0, y: 0 });
  
  const [contextMenu, setContextMenu] = useState<{ 
    x: number; y: number; worldPos: Position; type: 'canvas' | 'node'; nodeId?: string;
  } | null>(null);
  
  const [transitionDuration, setTransitionDuration] = useState(500);
  const lastActionTimeRef = useRef<number>(0);
  const [isSimulating, setIsSimulating] = useState(false);
  const [editingNode, setEditingNode] = useState<NodeData | null>(null);
  const dragStartSnapshotRef = useRef<{ nodes: NodeData[], edges: EdgeData[] } | null>(null);


  // --- File Operations ---
  const handleDownload = useCallback(() => {
    const project: FlowProject = {
      version: "1.0.0",
      metadata: { name: "Flow Project", createdAt: Date.now(), lastModified: Date.now() },
      viewport: transform, nodes, edges
    };
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(project, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `flow-${generateId()}.json`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  }, [nodes, edges, transform]);

  const handleUpload = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        const [isValid, errorMessage] = validateFlowProject(json);
        if (!isValid) {
          alert(`Error loading file: ${errorMessage}`);
          return;
        }
        const project = json as FlowProject;
        loadGraph(project);
        setTransform(project.viewport);
      } catch (err) {
        console.error(err);
        alert("Failed to parse JSON file.");
      }
    };
    reader.readAsText(file);
  }, [loadGraph, setTransform]);


  // --- Simulation Logic ---
  const toggleSimulation = useCallback(() => {
    if (!canRunSimulation && !isSimulating) return;

    setIsSimulating(prev => !prev);
    
    if (!isSimulating) {
        // Start Mock Simulation
        updateNodes(currentNodes => currentNodes.map((n, i) => ({
            ...n,
            status: i === 0 ? 'running' : 'idle',
            badges: i === 1 ? { count: 5 } : undefined
        })));

        setTimeout(() => {
             updateNodes(currentNodes => currentNodes.map((n, i) => ({
                ...n,
                status: i === 0 ? 'success' : (i === 1 ? 'running' : n.status),
                executionTime: i === 0 ? '0.4s' : undefined
            })));
        }, 1500);
    } else {
        // Stop Simulation
        updateNodes(currentNodes => currentNodes.map(n => ({ ...n, status: 'idle', badges: undefined })));
    }
  }, [isSimulating, updateNodes, canRunSimulation]);


  // --- Undo/Redo Logic ---
  const handleUndo = useCallback(() => {
    const now = Date.now();
    setTransitionDuration(now - lastActionTimeRef.current < 500 ? 100 : 500);
    lastActionTimeRef.current = now;
    undo();
  }, [undo]);

  const handleRedo = useCallback(() => {
    const now = Date.now();
    setTransitionDuration(now - lastActionTimeRef.current < 500 ? 100 : 500);
    lastActionTimeRef.current = now;
    redo();
  }, [redo]);

  const handleDelete = useCallback(() => {
    if (selectedNodeIds.size > 0) {
      removeNodes(Array.from(selectedNodeIds));
      setSelectedNodeIds(new Set());
    }
    if (selectedEdgeId) {
      removeEdge(selectedEdgeId);
      setSelectedEdgeId(null);
    }
  }, [selectedNodeIds, selectedEdgeId, removeNodes, removeEdge]);


  // --- Keyboard Shortcuts ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement) return;

      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); handleDelete(); }
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) { e.preventDefault(); handleUndo(); }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) { e.preventDefault(); handleRedo(); }
      if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); handleDownload(); }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo, handleRedo, handleDownload, handleDelete]);


  // --- Interaction Handlers ---
  const getPreciseHandlePos = useCallback((node: NodeData, type: 'source' | 'target', index: number): Position => {
    return getHandlePosition(node, type, index);
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) {
      // Pass the mouse coordinates (clientX, clientY) as the center point for zooming
      zoom(-e.deltaY * 0.001, { x: e.clientX, y: e.clientY });
    } else {
      pan(-e.deltaX, -e.deltaY);
    }
  }, [zoom, pan]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button === 0 && !e.shiftKey) {
      setIsPanning(true);
      setLastMousePos({ x: e.clientX, y: e.clientY });
      setSelectedNodeIds(new Set());
      setSelectedEdgeId(null);
      setContextMenu(null);
      setConnectionDraft(null);
    }
  }, []);

  const handleNodeMouseDown = useCallback((e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (connectionDraft) {
      // Logic for dropping a connection ONTO a node body
      let targetHandleType = connectionDraft.startType === 'target' ? 'source' : 'target';
      
      if (connectionDraft.sourceNodeId !== id) {
        let finalSourceId, finalSourceIndex, finalTargetId, finalTargetIndex;

        if (connectionDraft.startType === 'source') {
           finalSourceId = connectionDraft.sourceNodeId; finalSourceIndex = connectionDraft.sourceHandleIndex;
           finalTargetId = id; finalTargetIndex = 0; 
        } else {
           finalSourceId = id; finalSourceIndex = 0; 
           finalTargetId = connectionDraft.sourceNodeId; finalTargetIndex = connectionDraft.sourceHandleIndex;
        }

        const draftObj = { sourceNodeId: finalSourceId, sourceHandleIndex: finalSourceIndex, currentPosition: {x:0, y:0}, startType: 'source' as const };
        addEdge(draftObj, finalTargetId, finalTargetIndex);
        setConnectionDraft(null);
      }
      return;
    }
    if (e.button === 0) {
      dragStartSnapshotRef.current = { nodes, edges };
      setIsDraggingNode(id);
      setLastMousePos({ x: e.clientX, y: e.clientY });
      setSelectedNodeIds(new Set([id]));
      setSelectedEdgeId(null);
      setContextMenu(null);
    }
  }, [connectionDraft, nodes, edges, addEdge]);

  const handleNodeContextMenu = useCallback((e: React.MouseEvent, id: string) => {
    e.preventDefault(); e.stopPropagation();
    setSelectedNodeIds(new Set([id]));
    const worldPos = screenToWorld({ x: e.clientX, y: e.clientY }, transform);
    setContextMenu({ x: e.clientX, y: e.clientY, worldPos, type: 'node', nodeId: id });
    setConnectionDraft(null);
  }, [transform]);

  const handleHandleClick = useCallback((e: React.MouseEvent, nodeId: string, handleIndex: number, type: 'source' | 'target') => {
    e.stopPropagation();
    
    // Start Connection
    if (!connectionDraft) {
      const node = nodes.find((n) => n.id === nodeId);
      if (!node) return;
      const startPos = getPreciseHandlePos(node, type, handleIndex);
      setConnectionDraft({
        sourceNodeId: nodeId, sourceHandleIndex: handleIndex, currentPosition: startPos, startType: type
      });
      return;
    }

    // Complete Connection
    if (connectionDraft.sourceNodeId === nodeId) return; 

    let finalSourceId, finalSourceIndex, finalTargetId, finalTargetIndex;
    let isValidConnection = false;

    if (connectionDraft.startType === 'source' && type === 'target') {
      finalSourceId = connectionDraft.sourceNodeId; finalSourceIndex = connectionDraft.sourceHandleIndex;
      finalTargetId = nodeId; finalTargetIndex = handleIndex;
      isValidConnection = true;
    } else if (connectionDraft.startType === 'target' && type === 'source') {
      finalSourceId = nodeId; finalSourceIndex = handleIndex;
      finalTargetId = connectionDraft.sourceNodeId; finalTargetIndex = connectionDraft.sourceHandleIndex;
      isValidConnection = true;
    }

    if (isValidConnection) {
       const tempDraft = { sourceNodeId: finalSourceId!, sourceHandleIndex: finalSourceIndex!, currentPosition: {x:0, y:0}, startType: 'source' as const };
       addEdge(tempDraft, finalTargetId!, finalTargetIndex!);
       setConnectionDraft(null);
    }
  }, [nodes, connectionDraft, addEdge, getPreciseHandlePos]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const deltaX = e.clientX - lastMousePos.x;
    const deltaY = e.clientY - lastMousePos.y;
    setLastMousePos({ x: e.clientX, y: e.clientY });

    if (isPanning) {
      pan(deltaX, deltaY);
    } else if (isDraggingNode) {
      updateNodes((prev) => prev.map((node) => node.id === isDraggingNode ? {
              ...node, position: { x: node.position.x + deltaX / transform.zoom, y: node.position.y + deltaY / transform.zoom }
            } : node));
    } else if (connectionDraft) {
      const worldPos = screenToWorld({ x: e.clientX, y: e.clientY }, transform);
      setConnectionDraft((prev) => (prev ? { ...prev, currentPosition: worldPos } : null));
    }
  }, [isPanning, isDraggingNode, lastMousePos, transform, pan, updateNodes, connectionDraft]);

  const handleMouseUp = useCallback(() => {
    setIsPanning(false);
    if (isDraggingNode) {
      const draggedNode = nodes.find(n => n.id === isDraggingNode);
      const originalNode = dragStartSnapshotRef.current?.nodes.find(n => n.id === isDraggingNode);
      if (draggedNode && originalNode && dragStartSnapshotRef.current) {
        if (Math.abs(draggedNode.position.x - originalNode.position.x) > 1 || Math.abs(draggedNode.position.y - originalNode.position.y) > 1) { 
           pushSnapshot(dragStartSnapshotRef.current);
        }
      }
      updateNodes((prev) => prev.map((node) => node.id === isDraggingNode ? {
              ...node, position: { x: snapToGrid(node.position.x), y: snapToGrid(node.position.y) }
            } : node));
      setIsDraggingNode(null);
      dragStartSnapshotRef.current = null;
    }
  }, [isDraggingNode, updateNodes, nodes, pushSnapshot]);

  const onAddNode = useCallback((type: string, label: string) => {
    if (!contextMenu) return;
    const definition = BLOCK_REGISTRY[type];
    if (!definition) return;
    addNodeState({
      id: generateId(), type: type, label: label || definition.label, position: contextMenu.worldPos,
      width: 256, height: 140, inputs: definition.connectors.inputs, outputs: definition.connectors.outputs,
    });
    setContextMenu(null);
  }, [contextMenu, addNodeState]);

  // Derived State for Rendering
  const incomingConnectionsMap = useRef(new Map<string, boolean>()).current;
  incomingConnectionsMap.clear();
  edges.forEach(edge => incomingConnectionsMap.set(edge.target, true));

  const isAnyNodeDragging = isDraggingNode !== null;

  return (
    <div
      ref={containerRef}
      className="relative w-full h-screen overflow-hidden cursor-default select-none bg-gray-50 dark:bg-gray-950 transition-colors duration-300"
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onContextMenu={(e) => { e.preventDefault(); setContextMenu({ x: e.clientX, y: e.clientY, worldPos: screenToWorld({ x: e.clientX, y: e.clientY }, transform), type: 'canvas' }); setConnectionDraft(null); }}
      tabIndex={0}
    >
      <BackgroundGrid 
        transform={transform} 
        isDark={isDark} 
        customColor={customBgColor} 
      />

      <div
        className="absolute top-0 left-0 w-full h-full origin-top-left"
        style={{ transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.zoom})` }}
      >
        {/* Edge Layer */}
        <svg className="absolute top-0 left-0 overflow-visible w-full h-full pointer-events-none">
          {edges.map((edge) => {
            const source = nodes.find((n) => n.id === edge.source);
            const target = nodes.find((n) => n.id === edge.target);
            if (!source || !target) return null;
            return (
              <Edge
                key={edge.id}
                id={edge.id}
                source={getPreciseHandlePos(source, 'source', edge.sourceHandle)}
                target={getPreciseHandlePos(target, 'target', edge.targetHandle)}
                isSelected={selectedEdgeId === edge.id}
                transitionDuration={transitionDuration}
                enableTransition={!isAnyNodeDragging}
                isExecuting={isSimulating && source.status === 'success'}
                onSelect={(e, id) => { e.stopPropagation(); setSelectedEdgeId(id); setSelectedNodeIds(new Set()); }}
                onDelete={(id) => { removeEdge(id); setSelectedEdgeId(null); }}
              />
            );
          })}
          {connectionDraft && (() => {
            const anchorNode = nodes.find((n) => n.id === connectionDraft.sourceNodeId);
            if (!anchorNode) return null;
            const anchorPos = getPreciseHandlePos(anchorNode, connectionDraft.startType, connectionDraft.sourceHandleIndex);
            return (
              <Edge
                source={connectionDraft.startType === 'source' ? anchorPos : connectionDraft.currentPosition}
                target={connectionDraft.startType === 'source' ? connectionDraft.currentPosition : anchorPos}
                isDraft
                enableTransition={false}
              />
            );
          })()}
        </svg>

        {/* Node Layer */}
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
          <div className="pointer-events-auto">
            {nodes.map((node) => {
              const errorObj = validationErrors.find(e => e.id === node.id);
              // Only show error badge if simulation is NOT running and error exists
              const isInvalid = !!errorObj && !isSimulating;
              
              const nodeToRender = isInvalid 
                  ? { ...node, badges: { ...node.badges, error: true, count: 1, errorMessage: errorObj.message } }
                  : node;

              return (
                <GraphNode
                  key={node.id}
                  node={nodeToRender}
                  isSelected={selectedNodeIds.has(node.id)}
                  isDragging={isDraggingNode === node.id}
                  transitionDuration={transitionDuration}
                  hasIncomingConnection={incomingConnectionsMap.has(node.id)}
                  connectionDraft={connectionDraft}
                  onMouseDown={handleNodeMouseDown}
                  onDoubleClick={(e, n) => { e.stopPropagation(); setEditingNode(n); setContextMenu(null); }}
                  onHandleClick={handleHandleClick}
                  onContextMenu={handleNodeContextMenu}
                />
              )
            })}
          </div>
        </div>
      </div>

      {contextMenu && (
        <>
          <div className="absolute top-0 left-0 w-full h-full z-50 pointer-events-none">
            <div className="pointer-events-auto">
              <ContextMenu
                position={{ x: contextMenu.x, y: contextMenu.y }}
                onClose={() => setContextMenu(null)}
                onAddNode={onAddNode}
                type={contextMenu.type}
                onDeleteNode={() => { if (contextMenu.nodeId) removeNodes([contextMenu.nodeId]); setContextMenu(null); }}
                onEditNode={() => { if (contextMenu.nodeId) { const n = nodes.find(x => x.id === contextMenu.nodeId); if(n) setEditingNode(n); } setContextMenu(null); }}
              />
            </div>
          </div>
          <div className="absolute inset-0 z-40 pointer-events-auto" onMouseDown={() => setContextMenu(null)} />
        </>
      )}

      {editingNode && (
        <EditNodeModal
          node={editingNode}
          isOpen={!!editingNode}
          onClose={() => setEditingNode(null)}
          onSave={(id, l, t) => { const def = BLOCK_REGISTRY[t]; updateNodeData(id, { label: l, type: t, inputs: def?.connectors.inputs, outputs: def?.connectors.outputs }); }}
        />
      )}

      {/* Top Toolbar Molecule (Just Instructions now) */}
      <GraphToolbar />

      {/* Floating Controls Molecule (Contains Settings, Play, History, Zoom) */}
      <GraphControls 
        isDark={isDark}
        toggleTheme={toggleTheme}
        isSimulating={isSimulating}
        canRunSimulation={canRunSimulation}
        toggleSimulation={toggleSimulation}
        validationErrors={validationErrors}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onZoomIn={() => zoom(0.1)}
        onZoomOut={() => zoom(-0.1)}
        onResetView={reset}
        getNodeLabel={(id) => nodes.find(n => n.id === id)?.label || 'Unknown'}
        
        /* New props passed to Settings Panel via Controls */
        onUpload={handleUpload} 
        onDownload={handleDownload} 
        currentBgColor={customBgColor}
        onBgColorChange={setCustomBgColor}
      />
    </div>
  );
};