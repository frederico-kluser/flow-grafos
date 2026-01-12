import React, { useRef, useState, useCallback, useMemo } from 'react';
import { Network, Workflow } from 'lucide-react';

import { useGraphState } from './hooks/use-graph-state';
import { useGraphMode } from './hooks/use-graph-mode';
import { useViewport } from '../../hooks/useViewport';
import { useTheme } from '../../hooks/useTheme';
import { useGraphValidation } from '../../hooks/useGraphValidation';

import { screenToWorld } from '../../shared/utils/geometry';
import { snapToGrid } from '../../shared/utils/geometry';
import { generateId } from '../../shared/utils/id-generator';
import { getHandlePosition } from './utils/layout';
import { calculateAutoLayout } from './utils/auto-layout';
import { BLOCK_REGISTRY } from './config/blocks';

import { Position, NodeData, ConnectionDraft, FlowProject, EdgeData, HandleSide } from './types';

import { BackgroundGrid } from '../../components/BackgroundGrid';
import { ContextMenu } from '../../components/organisms/ContextMenu';
import { EdgeContextMenu } from '../../components/organisms/EdgeContextMenu';
import { EditNodeModal } from '../../components/organisms/EditNodeModal';
import { GraphControls } from '../../components/molecules/GraphControls';
import { GraphCanvasLayer } from './components/layers/GraphCanvasLayer';
import { GraphNodeLayer } from './components/layers/GraphNodeLayer';

export const GraphEditor: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Hooks Globais
  const { 
      nodes, edges, updateNodes, updateNodeData, updateEdgeData, 
      addEdge, removeEdge, removeNodes, addNode, loadGraph, 
      undo, redo, pushSnapshot, canUndo, canRedo 
  } = useGraphState();

  const { transform, pan, zoom, reset, setTransform } = useViewport();
  const { isDark, toggleTheme } = useTheme();
  const { mode, switchMode } = useGraphMode({ nodes, edges, viewport: transform, loadGraph, setTransform });
  const { isValid: canRunSimulation, validationErrors } = useGraphValidation(nodes, edges);

  // Estado Local de Interação
  const [selectedNodeIds, setSelectedNodeIds] = useState<Set<string>>(new Set());
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [isDraggingNodeId, setIsDraggingNodeId] = useState<string | null>(null);
  const [connectionDraft, setConnectionDraft] = useState<ConnectionDraft | null>(null);
  
  // Otimização: useRef para rastrear mouse evita re-renders excessivos durante o drag
  const lastMousePosRef = useRef<Position>({ x: 0, y: 0 });
  
  const [customBgColor, setCustomBgColor] = useState<string | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [editingNode, setEditingNode] = useState<NodeData | null>(null);
  
  // Context Menus
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; worldPos: Position; type: 'canvas' | 'node'; nodeId?: string; } | null>(null);
  const [edgeMenu, setEdgeMenu] = useState<{ x: number; y: number; edgeId: string; } | null>(null);

  const dragStartSnapshotRef = useRef<{ nodes: NodeData[], edges: EdgeData[] } | null>(null);
  
  const incomingConnectionsMap = useMemo(() => {
    const map = new Map<string, boolean>();
    edges.forEach(edge => map.set(edge.target, true));
    return map;
  }, [edges]);

  // --- Handlers ---

  const handleDownload = useCallback(() => {
    const project: FlowProject = {
      version: "1.0.0",
      metadata: { name: `${mode} project`, createdAt: Date.now(), lastModified: Date.now() },
      viewport: transform, nodes, edges, mode
    };
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(project, null, 2));
    const a = document.createElement('a'); a.href = dataStr; a.download = `${mode}-${generateId()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
  }, [nodes, edges, transform, mode]);

  const handleAutoLayout = useCallback(() => {
    if (nodes.length === 0) return;
    pushSnapshot({ nodes, edges });
    // CHANGE: Passing 'mode' to layout calculator
    const laidOutNodes = calculateAutoLayout(nodes, edges, mode);
    updateNodes(() => laidOutNodes);
    reset(); 
  }, [nodes, edges, mode, pushSnapshot, updateNodes, reset]);

  // MouseDown on Handle: Always starts a draft (for Drag-to-Connect)
  const handleHandleMouseDown = useCallback((e: React.MouseEvent, nodeId: string, idx: number, side: HandleSide) => {
    const node = nodes.find((n) => n.id === nodeId);
    if (!node) return;
    
    // Calculate exact start position
    const def = BLOCK_REGISTRY[node.type];
    let count = 0; 
    if (side === 'left') count = node.handles?.left ?? node.inputs ?? def?.connectors.left ?? 0;
    else if (side === 'right') count = node.handles?.right ?? node.outputs ?? def?.connectors.right ?? 0;
    else if (side === 'top') count = node.handles?.top ?? def?.connectors.top ?? 0;
    else if (side === 'bottom') count = node.handles?.bottom ?? def?.connectors.bottom ?? 0;
    const pos = getHandlePosition(node, side, idx, count);

    let startType: 'source' | 'target' | 'universal' = 'source';
    if (mode === 'flow' && side === 'left') startType = 'target';
    if (mode === 'mindmap') startType = 'universal';

    setConnectionDraft({ 
        sourceNodeId: nodeId, 
        sourceHandleIndex: idx, 
        sourceSide: side, 
        currentPosition: pos, 
        startType 
    });
  }, [nodes, mode]);

  // Handle MouseUp (Drop): Consolidates Logic for Connection Completion AND Auto-Create (Click)
  const handleHandleMouseUp = useCallback((e: React.MouseEvent, nodeId: string, idx: number, side: HandleSide) => {
    e.stopPropagation();
    
    if (!connectionDraft) return;

    // CASE 1: Clicked (Released on same handle) -> Auto Create Node (MindMap Only)
    if (connectionDraft.sourceNodeId === nodeId && connectionDraft.sourceHandleIndex === idx) {
        setConnectionDraft(null); // Clear draft

        if (mode === 'mindmap') {
            const sourceNode = nodes.find(n => n.id === nodeId);
            if (!sourceNode) return;

            const offset = 350;
            let newPos = { ...sourceNode.position };
            let targetSide: HandleSide = 'left';

            // Direction logic
            switch(side) {
                case 'right': newPos.x += offset; targetSide = 'left'; break;
                case 'left': newPos.x -= offset; targetSide = 'right'; break;
                case 'bottom': newPos.y += 200; targetSide = 'top'; break;
                case 'top': newPos.y -= 200; targetSide = 'bottom'; break;
            }

            const newNodeId = generateId();
            const newNode: NodeData = {
                id: newNodeId, type: 'mindmap_node', label: 'New Topic', position: newPos,
                width: 256, height: 140, handles: { top: 1, bottom: 1, left: 1, right: 1 }, inputs: 0, outputs: 0
            };
            addNode(newNode);
            addEdge({ 
                source: nodeId, sourceHandle: idx, sourceHandleSide: side, targetHandleSide: targetSide 
            }, newNodeId, 0); 
        }
        return;
    }

    // CASE 2: Dragged to different node -> Connect
    // Complete Connection logic (Flow & MindMap)
    let edgeData: Partial<EdgeData>;
    let targetId: string;
    let targetIndex: number;

    // Fix Reverse Connection (Input -> Output in Flow)
    if (mode === 'flow' && connectionDraft.startType === 'target') {
         edgeData = {
             source: nodeId, sourceHandle: idx, sourceHandleSide: side,
             target: connectionDraft.sourceNodeId, targetHandle: connectionDraft.sourceHandleIndex, targetHandleSide: connectionDraft.sourceSide
         };
         targetId = connectionDraft.sourceNodeId;
         targetIndex = connectionDraft.sourceHandleIndex;
    } else {
         edgeData = {
             source: connectionDraft.sourceNodeId, sourceHandle: connectionDraft.sourceHandleIndex, sourceHandleSide: connectionDraft.sourceSide,
             target: nodeId, targetHandle: idx, targetHandleSide: side 
         };
         targetId = nodeId;
         targetIndex = idx;
    }
    
    addEdge(edgeData, targetId, targetIndex);
    setConnectionDraft(null);
  }, [nodes, connectionDraft, addEdge, mode, addNode]);

  // --- Mouse Handlers Otimizados ---

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 0) { 
        setIsPanning(true); 
        lastMousePosRef.current = { x: e.clientX, y: e.clientY };
        setSelectedNodeIds(new Set()); 
        setSelectedEdgeId(null); 
        setContextMenu(null);
        setEdgeMenu(null); // Clear Edge Menu
        setConnectionDraft(null); 
    }
  };

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const dx = e.clientX - lastMousePosRef.current.x;
    const dy = e.clientY - lastMousePosRef.current.y;
    lastMousePosRef.current = { x: e.clientX, y: e.clientY };

    if (isPanning) {
        pan(dx, dy);
    } else if (isDraggingNodeId) {
        updateNodes(prev => prev.map(n => 
            n.id === isDraggingNodeId 
            ? { ...n, position: { x: n.position.x + dx/transform.zoom, y: n.position.y + dy/transform.zoom } } 
            : n
        ));
    } else if (connectionDraft) {
        setConnectionDraft(prev => prev ? { ...prev, currentPosition: screenToWorld({ x: e.clientX, y: e.clientY }, transform) } : null);
    }
  }, [isPanning, isDraggingNodeId, transform, pan, updateNodes, connectionDraft]);

  const handleMouseUp = () => {
    setIsPanning(false);
    
    // Logic: If we are dragging a connection and release mouse on CANVAS (not handle), we cancel.
    if (connectionDraft) {
        setConnectionDraft(null);
    }
    
    if (isDraggingNodeId) {
        updateNodes(prev => prev.map(n => 
             n.id === isDraggingNodeId 
             ? { ...n, position: { x: snapToGrid(n.position.x), y: snapToGrid(n.position.y) } } 
             : n
        ));

        const original = dragStartSnapshotRef.current?.nodes.find(n => n.id === isDraggingNodeId);
        const current = nodes.find(n => n.id === isDraggingNodeId);
        
        if (original && current) {
             const moved = Math.abs(original.position.x - current.position.x) > 1 || Math.abs(original.position.y - current.position.y) > 1;
             if (moved && dragStartSnapshotRef.current) {
                 pushSnapshot(dragStartSnapshotRef.current);
             }
        }
    }
    
    setIsDraggingNodeId(null);
    dragStartSnapshotRef.current = null;
  };

  const handleEdgeSelect = useCallback((e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      setSelectedEdgeId(id);
      setSelectedNodeIds(new Set());
      setContextMenu(null);
      setEdgeMenu({
          x: e.clientX,
          y: e.clientY,
          edgeId: id
      });
  }, []);

  return (
    <div ref={containerRef} className="relative w-full h-screen overflow-hidden bg-gray-50 dark:bg-gray-950 outline-none"
      onWheel={(e) => { e.preventDefault(); if (e.ctrlKey) zoom(-e.deltaY * 0.001, { x: e.clientX, y: e.clientY }); else pan(-e.deltaX, -e.deltaY); }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onContextMenu={(e) => { e.preventDefault(); setContextMenu({ x: e.clientX, y: e.clientY, worldPos: screenToWorld({ x: e.clientX, y: e.clientY }, transform), type: 'canvas' }); }}
      tabIndex={0}
    >
      <BackgroundGrid transform={transform} isDark={isDark} customColor={customBgColor} />
      
      {/* Mode Switcher */}
      <div className="absolute top-6 right-6 z-50 flex bg-white dark:bg-gray-800 rounded-lg p-1 border border-gray-200 dark:border-gray-700 shadow-sm">
        <button onClick={() => switchMode('flow')} className={`flex items-center gap-2 px-3 py-1.5 rounded text-sm transition-colors ${mode === 'flow' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-medium' : 'text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700'}`}><Workflow size={16}/> Flow</button>
        <button onClick={() => switchMode('mindmap')} className={`flex items-center gap-2 px-3 py-1.5 rounded text-sm transition-colors ${mode === 'mindmap' ? 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 font-medium' : 'text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700'}`}><Network size={16}/> Mind Map</button>
      </div>

      <GraphCanvasLayer nodes={nodes} edges={edges} transform={transform} mode={mode} selectedEdgeId={selectedEdgeId} connectionDraft={connectionDraft} transitionDuration={500} isSimulating={isSimulating} isDraggingNode={!!isDraggingNodeId} 
        onEdgeSelect={handleEdgeSelect} 
      />
      
      <GraphNodeLayer 
        nodes={nodes} transform={transform} selectedNodeIds={selectedNodeIds} draggingNodeId={isDraggingNodeId} connectionDraft={connectionDraft} validationErrors={validationErrors} isSimulating={isSimulating} transitionDuration={500} incomingConnectionsMap={incomingConnectionsMap}
        onNodeMouseDown={(e, id) => { 
            e.stopPropagation(); 
            setIsDraggingNodeId(id); 
            lastMousePosRef.current = { x: e.clientX, y: e.clientY }; 
            dragStartSnapshotRef.current = { nodes, edges }; 
            setSelectedNodeIds(new Set([id])); 
        }}
        onNodeDoubleClick={(e, n) => { e.stopPropagation(); setEditingNode(n); }}
        onHandleMouseUp={handleHandleMouseUp}
        onHandleMouseDown={handleHandleMouseDown}
        onContextMenu={(e, id) => { e.preventDefault(); e.stopPropagation(); setContextMenu({ x: e.clientX, y: e.clientY, worldPos: screenToWorld({ x: e.clientX, y: e.clientY }, transform), type: 'node', nodeId: id }); }}
      />

      {contextMenu && (
        <div className="absolute top-0 left-0 w-full h-full z-50 pointer-events-none">
          <div className="pointer-events-auto">
            <ContextMenu position={{ x: contextMenu.x, y: contextMenu.y }} mode={mode} onClose={() => setContextMenu(null)} 
              onAddNode={(type, label) => { const def = BLOCK_REGISTRY[type]; addNode({ id: generateId(), type, label, position: contextMenu.worldPos, width: 256, height: 140, inputs: def.connectors.left, outputs: def.connectors.right, handles: def.connectors }); }}
              type={contextMenu.type} onDeleteNode={() => { if (contextMenu.nodeId) removeNodes([contextMenu.nodeId]); }} onEditNode={() => contextMenu.nodeId && setEditingNode(nodes.find(n => n.id === contextMenu.nodeId) || null)}
            />
          </div>
          <div className="absolute inset-0 z-40 pointer-events-auto" onMouseDown={() => setContextMenu(null)} />
        </div>
      )}

      {/* Edge Context Menu */}
      {edgeMenu && (
        <div className="absolute top-0 left-0 w-full h-full z-50 pointer-events-none">
            <div className="pointer-events-auto">
                <EdgeContextMenu 
                    position={{ x: edgeMenu.x, y: edgeMenu.y }}
                    onClose={() => setEdgeMenu(null)}
                    onDelete={() => { removeEdge(edgeMenu.edgeId); setSelectedEdgeId(null); }}
                    onColorChange={(color) => updateEdgeData(edgeMenu.edgeId, { color })}
                />
            </div>
            <div className="absolute inset-0 z-40 pointer-events-auto" onMouseDown={() => setEdgeMenu(null)} />
        </div>
      )}

      {editingNode && <EditNodeModal node={editingNode} isOpen={!!editingNode} onClose={() => setEditingNode(null)} onSave={(id, l, t) => updateNodeData(id, { label: l, type: t })} />}
      
      <GraphControls isDark={isDark} toggleTheme={toggleTheme} isSimulating={isSimulating} canRunSimulation={canRunSimulation} toggleSimulation={() => setIsSimulating(p => !p)} validationErrors={validationErrors} canUndo={canUndo} canRedo={canRedo} onUndo={undo} onRedo={redo} onZoomIn={() => zoom(0.1)} onZoomOut={() => zoom(-0.1)} onResetView={reset} 
        onAutoLayout={handleAutoLayout}
        getNodeLabel={id => nodes.find(n => n.id === id)?.label || ''} onUpload={() => {}} onDownload={handleDownload} currentBgColor={customBgColor} onBgColorChange={setCustomBgColor} />
    </div>
  );
};