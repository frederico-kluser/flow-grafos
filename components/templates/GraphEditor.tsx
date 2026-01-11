import React, { useRef, useState, useCallback, useEffect, useMemo } from 'react';
import { Network, Workflow } from 'lucide-react';

// Hooks & Logic
import { useGraphState } from '../../hooks/useGraphState';
import { useViewport } from '../../hooks/useViewport';
import { useTheme } from '../../hooks/useTheme';
import { useGraphValidation } from '../../hooks/useGraphValidation';
import { useGraphMode } from '../../features/graph/hooks/use-graph-mode';

// Utils
import { screenToWorld } from '../../utils/screenToWorld';
import { snapToGrid } from '../../utils/snapToGrid';
import { generateId } from '../../utils/generateId';
import { BLOCK_REGISTRY } from '../../config/blocks';
import { getHandlePosition } from '../../utils/calculations/getHandlePosition';
import { validateFlowProject } from '../../utils/validation';

// Types
import { Position, ConnectionDraft, NodeData, EdgeData, FlowProject } from '../../types';

// Components
import { BackgroundGrid } from '../BackgroundGrid';
import { ContextMenu } from '../organisms/ContextMenu';
import { EditNodeModal } from '../organisms/EditNodeModal';
import { GraphControls } from '../molecules/GraphControls';
import { GraphCanvasLayer } from '../../features/graph/components/GraphCanvasLayer';
import { GraphNodeLayer } from '../../features/graph/components/GraphNodeLayer';

export const GraphEditor: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  // --- Global State ---
  const { 
    nodes, edges, updateNodes, updateNodeData, addEdge, removeEdge,
    removeNodes, addNode: addNodeState, loadGraph, undo, redo,
    pushSnapshot, canUndo, canRedo
  } = useGraphState();

  const { transform, pan, zoom, reset, setTransform } = useViewport();
  const { isDark, toggleTheme } = useTheme();

  // --- Mode Management (Feature Hook) ---
  const { mode, setMode, switchMode, clearSessionMemory, snapshotSession } = useGraphMode({
    nodes, edges, viewport: transform, loadGraph, setTransform
  });

  // --- Local Interaction State ---
  const [selectedNodeIds, setSelectedNodeIds] = useState<Set<string>>(new Set());
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [isDraggingNodeId, setIsDraggingNodeId] = useState<string | null>(null);
  const [connectionDraft, setConnectionDraft] = useState<ConnectionDraft | null>(null);
  const [lastMousePos, setLastMousePos] = useState<Position>({ x: 0, y: 0 });
  const [customBgColor, setCustomBgColor] = useState<string | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [editingNode, setEditingNode] = useState<NodeData | null>(null);
  
  const [contextMenu, setContextMenu] = useState<{ 
    x: number; y: number; worldPos: Position; type: 'canvas' | 'node'; nodeId?: string;
  } | null>(null);

  const dragStartSnapshotRef = useRef<{ nodes: NodeData[], edges: EdgeData[] } | null>(null);
  const transitionDuration = 500;

  // --- Validation ---
  const { isValid: canRunSimulation, validationErrors } = useGraphValidation(nodes, edges);

  // --- Memoized Helpers ---
  const incomingConnectionsMap = useMemo(() => {
    const map = new Map<string, boolean>();
    edges.forEach(edge => map.set(edge.target, true));
    return map;
  }, [edges]);

  // --- Handlers: File Operations ---
  const handleDownload = useCallback(() => {
    const project: FlowProject = {
      version: "1.0.0",
      metadata: { name: mode === 'mindmap' ? "Mind Map Project" : "Flow Project", createdAt: Date.now(), lastModified: Date.now() },
      viewport: transform, nodes, edges, mode
    };
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(project, null, 2));
    const a = document.createElement('a');
    a.href = dataStr;
    a.download = `${mode}-${generateId()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }, [nodes, edges, transform, mode]);

  const handleUpload = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        const { isValid, mode: detectedMode, error } = validateFlowProject(json);
        
        if (!isValid) {
          alert(`Error loading file: ${error}`);
          return;
        }

        const project = json as FlowProject;
        
        // Se modo mudar, salvar sessão atual antes
        if (detectedMode !== mode) {
             snapshotSession();
             setMode(detectedMode);
        }

        loadGraph(project);
        setTransform(project.viewport);
        clearSessionMemory(detectedMode);

      } catch (err) {
        console.error(err);
        alert("Failed to parse JSON file.");
      }
    };
    reader.readAsText(file);
  }, [loadGraph, setTransform, mode, snapshotSession, setMode, clearSessionMemory]);

  // --- Handlers: Mouse & Interaction ---
  const getPreciseHandlePos = useCallback((node: NodeData, side: 'top'|'bottom'|'left'|'right', index: number): Position => {
    let count = 0;
    const def = BLOCK_REGISTRY[node.type];
    if (side === 'left') count = node.handles?.left ?? node.inputs ?? def?.connectors.left ?? 0;
    if (side === 'right') count = node.handles?.right ?? node.outputs ?? def?.connectors.right ?? 0;
    if (side === 'top') count = node.handles?.top ?? def?.connectors.top ?? 0;
    if (side === 'bottom') count = node.handles?.bottom ?? def?.connectors.bottom ?? 0;
    return getHandlePosition(node, side, index, count);
  }, []);

  const handleHandleClick = useCallback((e: React.MouseEvent, nodeId: string, handleIndex: number, side: 'top'|'bottom'|'left'|'right') => {
    e.stopPropagation();
    
    // Feature: Mind Map Auto-Creation
    if (mode === 'mindmap') {
        const sourceNode = nodes.find(n => n.id === nodeId);
        if (!sourceNode) return;

        const offset = 350;
        let newPos = { ...sourceNode.position };
        let targetSide: 'top'|'bottom'|'left'|'right' = 'left';

        switch(side) {
            case 'right': newPos.x += offset; targetSide = 'left'; break;
            case 'left': newPos.x -= offset; targetSide = 'right'; break;
            case 'bottom': newPos.y += 200; targetSide = 'top'; break;
            case 'top': newPos.y -= 200; targetSide = 'bottom'; break;
        }

        const newNodeId = generateId();
        const newNode: NodeData = {
            id: newNodeId,
            type: 'mindmap_node',
            label: 'New Topic',
            position: newPos,
            width: 256,
            height: 140,
            handles: { top: 1, bottom: 1, left: 1, right: 1 },
            inputs: 0, outputs: 0
        };

        // Mock draft for immediate connection
        const mockDraft: ConnectionDraft = {
            sourceNodeId: nodeId,
            sourceHandleIndex: handleIndex,
            sourceSide: side,
            currentPosition: {x:0, y:0},
            startType: 'source'
        };

        addNodeState(newNode);
        addEdge(mockDraft, newNodeId, 0); 
        return;
    }

    // Standard Flow Logic
    if (!connectionDraft) {
      const node = nodes.find((n) => n.id === nodeId);
      if (!node) return;
      
      const startPos = getPreciseHandlePos(node, side, handleIndex);
      let startType: 'source' | 'target' | 'universal' = 'source';
      if (mode === 'flow' && side === 'left') startType = 'target';

      setConnectionDraft({
        sourceNodeId: nodeId, 
        sourceHandleIndex: handleIndex, 
        sourceSide: side,
        currentPosition: startPos, 
        startType: startType as any
      });
      return;
    }

    if (connectionDraft.sourceNodeId === nodeId) return; 

    addEdge(
        { ...connectionDraft, sourceSide: connectionDraft.sourceSide }, 
        nodeId, 
        handleIndex
    );
    setConnectionDraft(null);
  }, [nodes, connectionDraft, addEdge, getPreciseHandlePos, mode, addNodeState]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const deltaX = e.clientX - lastMousePos.x;
    const deltaY = e.clientY - lastMousePos.y;
    setLastMousePos({ x: e.clientX, y: e.clientY });

    if (isPanning) {
      pan(deltaX, deltaY);
    } else if (isDraggingNodeId) {
      updateNodes((prev) => prev.map((node) => node.id === isDraggingNodeId ? {
          ...node, 
          position: { 
            x: node.position.x + deltaX / transform.zoom, 
            y: node.position.y + deltaY / transform.zoom 
          }
        } : node));
    } else if (connectionDraft) {
      const worldPos = screenToWorld({ x: e.clientX, y: e.clientY }, transform);
      setConnectionDraft((prev) => (prev ? { ...prev, currentPosition: worldPos } : null));
    }
  }, [isPanning, isDraggingNodeId, lastMousePos, transform, pan, updateNodes, connectionDraft]);

  const handleMouseUp = useCallback(() => {
    setIsPanning(false);
    if (isDraggingNodeId) {
        const draggedNode = nodes.find(n => n.id === isDraggingNodeId);
        const originalNode = dragStartSnapshotRef.current?.nodes.find(n => n.id === isDraggingNodeId);
        
        if (draggedNode && originalNode && dragStartSnapshotRef.current) {
            const hasMoved = Math.abs(draggedNode.position.x - originalNode.position.x) > 1 || 
                             Math.abs(draggedNode.position.y - originalNode.position.y) > 1;
            if (hasMoved) { 
               pushSnapshot(dragStartSnapshotRef.current);
            }
        }
        updateNodes((prev) => prev.map((node) => node.id === isDraggingNodeId ? {
             ...node, position: { x: snapToGrid(node.position.x), y: snapToGrid(node.position.y) }
        } : node));
        
        setIsDraggingNodeId(null);
        dragStartSnapshotRef.current = null;
    }
  }, [isDraggingNodeId, updateNodes, nodes, pushSnapshot]);

  // --- Keyboard & Shortcuts ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement instanceof HTMLInputElement) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        if (selectedNodeIds.size > 0) {
          removeNodes(Array.from(selectedNodeIds));
          setSelectedNodeIds(new Set());
        }
        if (selectedEdgeId) {
          removeEdge(selectedEdgeId);
          setSelectedEdgeId(null);
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo(); }
      if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); handleDownload(); }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, handleDownload, selectedNodeIds, selectedEdgeId, removeNodes, removeEdge]);

  // --- Render ---
  return (
    <div
      ref={containerRef}
      className="relative w-full h-screen overflow-hidden cursor-default select-none bg-gray-50 dark:bg-gray-950 transition-colors duration-300"
      onWheel={(e) => {
        e.preventDefault();
        if (e.ctrlKey || e.metaKey) zoom(-e.deltaY * 0.001, { x: e.clientX, y: e.clientY });
        else pan(-e.deltaX, -e.deltaY);
      }}
      onMouseDown={(e) => {
        if (e.button === 0 && !e.shiftKey) {
          setIsPanning(true);
          setLastMousePos({ x: e.clientX, y: e.clientY });
          setSelectedNodeIds(new Set());
          setSelectedEdgeId(null);
          setContextMenu(null);
          setConnectionDraft(null);
        }
      }}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onContextMenu={(e) => { 
        e.preventDefault(); 
        setContextMenu({ 
          x: e.clientX, y: e.clientY, 
          worldPos: screenToWorld({ x: e.clientX, y: e.clientY }, transform), 
          type: 'canvas' 
        }); 
        setConnectionDraft(null); 
      }}
      tabIndex={0}
    >
      <BackgroundGrid transform={transform} isDark={isDark} customColor={customBgColor} />

      {/* Mode Selector */}
      <div className="absolute top-6 right-6 z-50 flex bg-white dark:bg-gray-800 rounded-lg p-1 shadow-md border border-gray-200 dark:border-gray-700">
        <button
          onClick={() => switchMode('flow')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
            mode === 'flow' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' : 'text-gray-500'
          }`}
        >
          <Workflow size={16} /> <span>Flow</span>
        </button>
        <button
          onClick={() => switchMode('mindmap')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
            mode === 'mindmap' ? 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400' : 'text-gray-500'
          }`}
        >
          <Network size={16} /> <span>Mind Map</span>
        </button>
      </div>

      <GraphCanvasLayer 
        nodes={nodes}
        edges={edges}
        transform={transform}
        mode={mode}
        selectedEdgeId={selectedEdgeId}
        connectionDraft={connectionDraft}
        transitionDuration={transitionDuration}
        isSimulating={isSimulating}
        isDraggingNode={!!isDraggingNodeId}
        onEdgeSelect={(e, id) => { e.stopPropagation(); setSelectedEdgeId(id); setSelectedNodeIds(new Set()); }}
        onEdgeDelete={(id) => { removeEdge(id); setSelectedEdgeId(null); }}
      />

      <GraphNodeLayer 
        nodes={nodes}
        transform={transform}
        selectedNodeIds={selectedNodeIds}
        draggingNodeId={isDraggingNodeId}
        connectionDraft={connectionDraft}
        validationErrors={validationErrors}
        isSimulating={isSimulating}
        transitionDuration={transitionDuration}
        incomingConnectionsMap={incomingConnectionsMap}
        onNodeMouseDown={(e, id) => {
          e.stopPropagation();
          if (connectionDraft && connectionDraft.sourceNodeId !== id) return;
          if (e.button === 0) {
            dragStartSnapshotRef.current = { nodes, edges };
            setIsDraggingNodeId(id);
            setLastMousePos({ x: e.clientX, y: e.clientY });
            setSelectedNodeIds(new Set([id]));
            setSelectedEdgeId(null);
            setContextMenu(null);
          }
        }}
        onNodeDoubleClick={(e, n) => { e.stopPropagation(); setEditingNode(n); setContextMenu(null); }}
        onHandleClick={handleHandleClick}
        onContextMenu={(e, id) => {
          e.preventDefault(); e.stopPropagation();
          setContextMenu({
            x: e.clientX, y: e.clientY,
            worldPos: screenToWorld({ x: e.clientX, y: e.clientY }, transform),
            type: 'node', nodeId: id
          });
        }}
      />

      {contextMenu && (
        <>
          <div className="absolute top-0 left-0 w-full h-full z-50 pointer-events-none">
            <div className="pointer-events-auto">
              <ContextMenu
                position={{ x: contextMenu.x, y: contextMenu.y }}
                mode={mode}
                onClose={() => setContextMenu(null)}
                onAddNode={(type, label) => {
                  if (!contextMenu) return;
                  const def = BLOCK_REGISTRY[type];
                  if (!def) return;
                  addNodeState({
                    id: generateId(), type, label: label || def.label, position: contextMenu.worldPos,
                    width: 256, height: 140, 
                    inputs: def.connectors.left, outputs: def.connectors.right,
                    handles: { left: def.connectors.left, right: def.connectors.right, top: def.connectors.top, bottom: def.connectors.bottom }
                  });
                  setContextMenu(null);
                }}
                type={contextMenu.type}
                onDeleteNode={() => { if (contextMenu.nodeId) removeNodes([contextMenu.nodeId]); setContextMenu(null); }}
                onEditNode={() => { 
                  if (contextMenu.nodeId) { 
                    const n = nodes.find(x => x.id === contextMenu.nodeId); 
                    if(n) setEditingNode(n); 
                  } 
                  setContextMenu(null); 
                }}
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
          onSave={(id, l, t) => { 
            const def = BLOCK_REGISTRY[t]; 
            updateNodeData(id, { 
              label: l, type: t, 
              inputs: def?.connectors.left, outputs: def?.connectors.right 
            }); 
          }}
        />
      )}

      <GraphControls 
        isDark={isDark}
        toggleTheme={toggleTheme}
        isSimulating={isSimulating}
        canRunSimulation={canRunSimulation}
        toggleSimulation={() => {
            if (!canRunSimulation && !isSimulating) return;
            setIsSimulating(prev => !prev);
            if (!isSimulating) setTimeout(() => setIsSimulating(false), 1500);
        }}
        validationErrors={validationErrors}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={undo}
        onRedo={redo}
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