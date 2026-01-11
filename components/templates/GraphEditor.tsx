import React, { useRef, useState, useCallback, useEffect } from 'react';
import { Network, Workflow } from 'lucide-react';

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
import { Position, ConnectionDraft, NodeData, EdgeData, FlowProject, EditorMode, ViewportTransform } from '../../types';

// Components
import { BackgroundGrid } from '../BackgroundGrid';
import { GraphNode } from '../organisms/GraphNode';
import { Edge } from '../molecules/Edge';
import { ContextMenu } from '../organisms/ContextMenu';
import { EditNodeModal } from '../organisms/EditNodeModal';
// GraphToolbar removed
import { GraphControls } from '../molecules/GraphControls';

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
  
  // EDITOR MODE STATE
  const [mode, setMode] = useState<EditorMode>('flow');

  // --- MODE MEMORY MANAGEMENT ---
  // Stores the state of the graph that is NOT currently active
  const sessionMemory = useRef<{
    flow: { nodes: NodeData[]; edges: EdgeData[]; viewport: ViewportTransform } | null;
    mindmap: { nodes: NodeData[]; edges: EdgeData[]; viewport: ViewportTransform } | null;
  }>({
    flow: null, // Initial flow state is handled by useGraphState on mount
    mindmap: null
  });

  // Switch Mode Handler
  const handleModeSwitch = (targetMode: EditorMode) => {
    if (targetMode === mode) return;

    // 1. Save current state AND VIEWPORT to memory
    sessionMemory.current[mode] = { nodes, edges, viewport: transform };

    // 2. Load target state
    if (sessionMemory.current[targetMode]) {
        // Restore existing session
        const stored = sessionMemory.current[targetMode]!;
        
        loadGraph({
            version: "1.0.0",
            metadata: { name: "Switched Mode", createdAt: Date.now(), lastModified: Date.now() },
            viewport: stored.viewport, // Restore the specific viewport for this mode
            nodes: stored.nodes,
            edges: stored.edges,
            mode: targetMode
        });
        
        // Explicitly update viewport hook
        setTransform(stored.viewport);

    } else {
        // Initialize New Session
        if (targetMode === 'mindmap') {
            // INIT MINDMAP: Single Center Node
            const rootId = generateId();
            const rootNode: NodeData = {
                id: rootId,
                type: 'mindmap_node',
                label: 'Central Topic',
                position: { x: 0, y: 0 }, // Center of world
                width: 256,
                height: 140,
                handles: { top: 1, bottom: 1, left: 1, right: 1 }, // Explicit handles
                inputs: 0, outputs: 0
            };
            
            // Center the camera on the new node
            const centerView = { x: window.innerWidth/2 - 128, y: window.innerHeight/2 - 70, zoom: 1 };

            loadGraph({
                version: "1.0.0",
                metadata: { name: "New Mind Map", createdAt: Date.now(), lastModified: Date.now() },
                viewport: centerView,
                nodes: [rootNode],
                edges: [],
                mode: targetMode
            });
            setTransform(centerView);
        } else {
            // INIT FLOW (Fallback)
            const defaultView = { x: 0, y: 0, zoom: 1 };
            loadGraph({
                version: "1.0.0",
                metadata: { name: "New Flow", createdAt: Date.now(), lastModified: Date.now() },
                viewport: defaultView,
                nodes: [],
                edges: [],
                mode: targetMode
            });
            setTransform(defaultView);
        }
    }

    setMode(targetMode);
  };

  // New Validation Hook
  const { isValid: canRunSimulation, validationErrors } = useGraphValidation(nodes, edges);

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
  const [isSimulating, setIsSimulating] = useState(false);
  const [editingNode, setEditingNode] = useState<NodeData | null>(null);
  const dragStartSnapshotRef = useRef<{ nodes: NodeData[], edges: EdgeData[] } | null>(null);


  // --- File Operations ---
  const handleDownload = useCallback(() => {
    const project: FlowProject = {
      version: "1.0.0",
      metadata: { name: "Flow Project", createdAt: Date.now(), lastModified: Date.now() },
      viewport: transform, nodes, edges, mode
    };
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(project, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `flow-${generateId()}.json`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  }, [nodes, edges, transform, mode]);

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
        if(project.mode) setMode(project.mode);
        // Clear memory on explicit load to avoid weird state merging
        sessionMemory.current = { flow: null, mindmap: null };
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
    // (Mock simulation logic omitted for brevity, same as before)
    if (!isSimulating) {
        setTimeout(() => { setIsSimulating(false); }, 1500);
    }
  }, [isSimulating, canRunSimulation]);

  // --- Undo/Redo/Delete Handlers (Same as before) ---
  const handleUndo = useCallback(() => { undo(); }, [undo]);
  const handleRedo = useCallback(() => { redo(); }, [redo]);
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
      if (document.activeElement instanceof HTMLInputElement) return;
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); handleDelete(); }
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); handleUndo(); }
      if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); handleDownload(); }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo, handleDownload, handleDelete]);


  // --- Interaction Handlers ---
  const getPreciseHandlePos = useCallback((node: NodeData, side: 'top'|'bottom'|'left'|'right', index: number): Position => {
    // Determine handle count for that side
    let count = 0;
    const def = BLOCK_REGISTRY[node.type];
    
    // Check local override or default config
    if (side === 'left') count = node.handles?.left ?? node.inputs ?? def?.connectors.left ?? 0;
    if (side === 'right') count = node.handles?.right ?? node.outputs ?? def?.connectors.right ?? 0;
    if (side === 'top') count = node.handles?.top ?? def?.connectors.top ?? 0;
    if (side === 'bottom') count = node.handles?.bottom ?? def?.connectors.bottom ?? 0;

    return getHandlePosition(node, side, index, count);
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) {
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
    // Drop logic...
    if (connectionDraft && connectionDraft.sourceNodeId !== id) {
       // Auto-connect to appropriate side logic could go here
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
  }, [connectionDraft, nodes, edges]);

  const handleNodeContextMenu = useCallback((e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      worldPos: screenToWorld({ x: e.clientX, y: e.clientY }, transform),
      type: 'node',
      nodeId: id
    });
  }, [transform]);

  const handleHandleClick = useCallback((e: React.MouseEvent, nodeId: string, handleIndex: number, side: 'top'|'bottom'|'left'|'right') => {
    e.stopPropagation();
    
    // Start Connection
    if (!connectionDraft) {
      const node = nodes.find((n) => n.id === nodeId);
      if (!node) return;
      const startPos = getPreciseHandlePos(node, side, handleIndex);
      
      let startType: 'source' | 'target' | 'universal' = 'source';
      if (mode === 'flow' && side === 'left') startType = 'target';
      if (mode === 'mindmap') startType = 'universal';

      setConnectionDraft({
        sourceNodeId: nodeId, 
        sourceHandleIndex: handleIndex, 
        sourceSide: side,
        currentPosition: startPos, 
        startType: startType as any
      });
      return;
    }

    // Complete Connection
    if (connectionDraft.sourceNodeId === nodeId) return; 

    // Create the edge
    addEdge(
        { 
            ...connectionDraft, 
            sourceSide: connectionDraft.sourceSide 
        }, 
        nodeId, 
        handleIndex
    );
    setConnectionDraft(null);
  }, [nodes, connectionDraft, addEdge, getPreciseHandlePos, mode]);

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
        // Snap logic & History push...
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
    
    // Initialize handles based on definition
    const handles = {
        left: definition.connectors.left,
        right: definition.connectors.right,
        top: definition.connectors.top,
        bottom: definition.connectors.bottom
    };

    addNodeState({
      id: generateId(), 
      type: type, 
      label: label || definition.label, 
      position: contextMenu.worldPos,
      width: 256, 
      height: 140, 
      inputs: definition.connectors.left, // Legacy support
      outputs: definition.connectors.right, // Legacy support
      handles: handles
    });
    setContextMenu(null);
  }, [contextMenu, addNodeState]);

  // Derived
  const incomingConnectionsMap = useRef(new Map<string, boolean>()).current;
  incomingConnectionsMap.clear();
  edges.forEach(edge => incomingConnectionsMap.set(edge.target, true));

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
      <BackgroundGrid transform={transform} isDark={isDark} customColor={customBgColor} />

      {/* --- MODE SELECTOR (Top Right) --- */}
      <div className="absolute top-6 right-6 z-50 flex bg-white dark:bg-gray-800 rounded-lg p-1 shadow-md border border-gray-200 dark:border-gray-700">
        <button
          onClick={() => handleModeSwitch('flow')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
            mode === 'flow' 
              ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' 
              : 'text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700'
          }`}
        >
          <Workflow size={16} />
          <span>Flow</span>
        </button>
        <button
          onClick={() => handleModeSwitch('mindmap')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
            mode === 'mindmap' 
              ? 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400' 
              : 'text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700'
          }`}
        >
          <Network size={16} />
          <span>Mind Map</span>
        </button>
      </div>

      <div className="absolute top-0 left-0 w-full h-full origin-top-left" style={{ transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.zoom})` }}>
        <svg className="absolute top-0 left-0 overflow-visible w-full h-full pointer-events-none">
          {edges.map((edge) => {
            const source = nodes.find((n) => n.id === edge.source);
            const target = nodes.find((n) => n.id === edge.target);
            if (!source || !target) return null;
            
            const isOmni = mode === 'mindmap'; 

            // Fallback for visual compatibility
            const sSide = edge.sourceHandleSide || (isOmni ? 'right' : 'right');
            const tSide = edge.targetHandleSide || (isOmni ? 'left' : 'left');

            const start = getPreciseHandlePos(source, sSide, edge.sourceHandle);
            const end = getPreciseHandlePos(target, tSide, edge.targetHandle);

            return (
              <Edge
                key={edge.id}
                id={edge.id}
                source={start}
                target={end}
                isSelected={selectedEdgeId === edge.id}
                transitionDuration={transitionDuration}
                enableTransition={!isDraggingNode}
                isExecuting={isSimulating && source.status === 'success'}
                onSelect={(e, id) => { e.stopPropagation(); setSelectedEdgeId(id); setSelectedNodeIds(new Set()); }}
                onDelete={(id) => { removeEdge(id); setSelectedEdgeId(null); }}
              />
            );
          })}
          
          {connectionDraft && (() => {
            const anchorNode = nodes.find((n) => n.id === connectionDraft.sourceNodeId);
            if (!anchorNode) return null;
            const anchorPos = getPreciseHandlePos(anchorNode, connectionDraft.sourceSide, connectionDraft.sourceHandleIndex);
            return (
              <Edge
                source={anchorPos}
                target={connectionDraft.currentPosition}
                isDraft
                enableTransition={false}
              />
            );
          })()}
        </svg>

        <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
          <div className="pointer-events-auto">
            {nodes.map((node) => {
              const errorObj = validationErrors.find(e => e.id === node.id);
              const isInvalid = !!errorObj && !isSimulating;
              const nodeToRender = isInvalid ? { ...node, badges: { ...node.badges, error: true, count: 1, errorMessage: errorObj.message } } : node;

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
                mode={mode} // Pass mode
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
          onSave={(id, l, t) => { const def = BLOCK_REGISTRY[t]; updateNodeData(id, { label: l, type: t, inputs: def?.connectors.left, outputs: def?.connectors.right }); }}
        />
      )}

      {/* GraphToolbar REMOVED */}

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
        onUpload={handleUpload} 
        onDownload={handleDownload} 
        currentBgColor={customBgColor}
        onBgColorChange={setCustomBgColor}
      />
    </div>
  );
};