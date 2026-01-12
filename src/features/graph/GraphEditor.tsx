import React, { useRef, useState, useCallback, useMemo, useEffect } from 'react';
import { Network, Workflow, Save } from 'lucide-react';

import { useGraphState } from './hooks/use-graph-state';
import { useGraphMode } from './hooks/use-graph-mode';
import { useGraphInteractions } from './hooks/use-graph-interactions';
import { useViewport } from '../../hooks/useViewport';
import { useTheme } from '../../hooks/useTheme';
import { useGraphValidation } from '../../hooks/useGraphValidation';

import { generateId } from '../../shared/utils/id-generator';
import { calculateAutoLayout } from './utils/auto-layout';
import { BLOCK_REGISTRY } from './config/blocks';
import { getHandlePosition } from './utils/layout';
import { saveProjectToDB, loadProjectFromDB } from '../../shared/utils/persistence';

import { Position, HandleSide, NodeData, FlowProject } from './types';
import { BackgroundGrid } from '../../components/BackgroundGrid';
import { ContextMenu } from '../../components/organisms/ContextMenu';
import { EditNodeModal } from '../../components/organisms/EditNodeModal';
import { GraphControls } from '../../components/molecules/GraphControls';
import { GraphCanvasLayer } from './components/layers/GraphCanvasLayer';
import { GraphNodeLayer } from './components/layers/GraphNodeLayer';
import { screenToWorld, snapToGrid } from '../../shared/utils/geometry';

export const GraphEditor: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // State
  const { nodes, edges, updateNodes, updateNodeData, addEdge, removeEdge, removeNodes, addNode, loadGraph, undo, redo, pushSnapshot, canUndo, canRedo } = useGraphState();
  const { transform, pan, zoom, reset, setTransform } = useViewport();
  const { isDark, toggleTheme } = useTheme();
  const { mode, switchMode, setMode } = useGraphMode({ nodes, edges, viewport: transform, loadGraph, setTransform });
  const { isValid, validationErrors } = useGraphValidation(nodes, edges);

  const [isSimulating, setIsSimulating] = useState(false);
  const [editingNode, setEditingNode] = useState<string | null>(null);
  const [contextMenu, setCtxMenu] = useState<{ x: number, y: number, worldPos: Position, type: 'canvas'|'node', nodeId?: string } | null>(null);
  
  // Loading State
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const interact = useGraphInteractions({ transform, pan, updateNodes, nodes });
  
  // --- PERSISTENCE: LOAD ON MOUNT ---
  useEffect(() => {
    const init = async () => {
      const savedProject = await loadProjectFromDB();
      if (savedProject) {
        // Load data from DB
        loadGraph(savedProject);
        setTransform(savedProject.viewport);
        if (savedProject.mode) setMode(savedProject.mode);
      }
      setIsLoaded(true);
    };
    init();
  }, [loadGraph, setTransform, setMode]);

  // --- PERSISTENCE: AUTO-SAVE ---
  useEffect(() => {
    if (!isLoaded) return; // Don't save empty state while loading

    const saveData = async () => {
      setIsSaving(true);
      const project: FlowProject = {
        version: "1.0.0",
        metadata: { name: "AutoSave", createdAt: Date.now(), lastModified: Date.now() },
        viewport: transform,
        nodes,
        edges,
        mode
      };
      await saveProjectToDB(project);
      setTimeout(() => setIsSaving(false), 500);
    };

    const debounce = setTimeout(saveData, 1000); // Autosave 1s after last change
    return () => clearTimeout(debounce);

  }, [nodes, edges, transform, mode, isLoaded]);

  // --- Logic: Mind Map Creation ---
  const createConnectedNode = useCallback((parentId: string, parentSide: HandleSide, parentIdx: number, positionOverride?: Position) => {
    const parentNode = nodes.find(n => n.id === parentId);
    if (!parentNode) return;

    let newPos = positionOverride ? { ...positionOverride } : { ...parentNode.position };
    let targetSide: HandleSide = 'left';

    if (!positionOverride) {
        const siblingEdges = edges.filter(e => e.source === parentId && e.sourceHandleSide === parentSide);
        const siblingNodes = siblingEdges
            .map(e => nodes.find(n => n.id === e.target))
            .filter(n => n !== undefined) as NodeData[];

        if (siblingNodes.length > 0) {
            const isVerticalStack = parentSide === 'right' || parentSide === 'left';
            if (isVerticalStack) {
                const lastNode = siblingNodes.reduce((prev, curr) => (curr.position.y > prev.position.y ? curr : prev), siblingNodes[0]);
                newPos.y = lastNode.position.y + lastNode.height + 50; 
                newPos.x = lastNode.position.x;
            } else {
                const lastNode = siblingNodes.reduce((prev, curr) => (curr.position.x > prev.position.x ? curr : prev), siblingNodes[0]);
                newPos.x = lastNode.position.x + lastNode.width + 50; 
                newPos.y = lastNode.position.y;
            }
        } else {
            const offset = 350;
            switch(parentSide) {
                case 'right': newPos.x += offset; break;
                case 'left': newPos.x -= offset; break;
                case 'bottom': newPos.y += 200; break;
                case 'top': newPos.y -= 200; break;
            }
        }

        switch(parentSide) {
            case 'right': targetSide = 'left'; break;
            case 'left': targetSide = 'right'; break;
            case 'bottom': targetSide = 'top'; break;
            case 'top': targetSide = 'bottom'; break;
        }
    } else {
        const dx = positionOverride.x - parentNode.position.x;
        const dy = positionOverride.y - parentNode.position.y;
        targetSide = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'left' : 'right') : (dy > 0 ? 'top' : 'bottom');
    }

    const newNodeId = generateId();
    addNode({
        id: newNodeId, type: 'mindmap_node', label: 'New Topic', position: newPos, width: 256, height: 100,
        handles: { top: 1, bottom: 1, left: 1, right: 1 }, inputs: 0, outputs: 0
    });
    
    addEdge({ source: parentId, sourceHandle: parentIdx, sourceHandleSide: parentSide }, newNodeId, 0, targetSide);
  }, [nodes, edges, addNode, addEdge]);

  // --- Handlers ---
  const handleHandleDown = useCallback((e: React.MouseEvent, nodeId: string, idx: number, side: HandleSide) => {
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;
    const def = BLOCK_REGISTRY[node.type];
    const count = side === 'left' ? (node.handles?.left ?? node.inputs) : (node.handles?.right ?? node.outputs);
    const pos = getHandlePosition(node, side, idx, count || 0);
    
    interact.setConnectionDraft({ 
        sourceNodeId: nodeId, sourceHandleIndex: idx, sourceSide: side, currentPosition: pos, 
        startType: mode === 'flow' && side === 'left' ? 'target' : 'source' 
    });
  }, [nodes, mode, interact]);

  const handleHandleUp = useCallback((e: React.MouseEvent, nodeId: string, idx: number, side: HandleSide) => {
    e.stopPropagation();
    const draft = interact.connectionDraft;
    if (!draft) return;
    
    if (draft.sourceNodeId !== nodeId) {
      addEdge(draft, nodeId, idx, side);
    } else if (mode === 'mindmap') {
       createConnectedNode(nodeId, side, idx); 
    }
    interact.setConnectionDraft(null);
  }, [interact, nodes, mode, addEdge, createConnectedNode]);

  const handleCanvasMouseUp = useCallback((e: React.MouseEvent) => {
      if (interact.connectionDraft && mode === 'mindmap') {
          const worldPos = screenToWorld({x: e.clientX, y: e.clientY}, transform);
          createConnectedNode(interact.connectionDraft.sourceNodeId, interact.connectionDraft.sourceSide, interact.connectionDraft.sourceHandleIndex, { x: snapToGrid(worldPos.x), y: snapToGrid(worldPos.y) });
      }
      interact.handleMouseUp((id, start, end) => { if(Math.abs(start.x-end.x)>1 || Math.abs(start.y-end.y)>1) pushSnapshot(); });
  }, [interact, mode, transform, createConnectedNode, pushSnapshot]);

  const incomingMap = useMemo(() => { const m = new Map(); edges.forEach(e => m.set(e.target, true)); return m; }, [edges]);

  // Prevent rendering until DB check is complete to avoid flash of default content
  if (!isLoaded) {
      return <div className="w-full h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 text-gray-400">Loading Workspace...</div>;
  }

  return (
    <div ref={containerRef} className="relative w-full h-screen overflow-hidden bg-gray-50 dark:bg-gray-950 outline-none"
      onWheel={(e) => { e.preventDefault(); e.ctrlKey ? zoom(-e.deltaY * 0.001, {x:e.clientX,y:e.clientY}) : pan(-e.deltaX, -e.deltaY); }}
      onMouseDown={interact.handleMouseDown} onMouseMove={interact.handleMouseMove} onMouseUp={handleCanvasMouseUp}
      onContextMenu={(e) => { e.preventDefault(); setCtxMenu({x:e.clientX, y:e.clientY, worldPos: screenToWorld({x:e.clientX, y:e.clientY}, transform), type:'canvas'}); }} tabIndex={0}>
      
      <BackgroundGrid transform={transform} isDark={isDark} />
      
      {/* Top Bar with Saving Indicator */}
      <div className="absolute top-6 right-6 z-50 flex items-center gap-3 pointer-events-none">
        {isSaving && (
          <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur px-3 py-1.5 rounded-full border border-gray-200 dark:border-gray-700 shadow-sm flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
            <Save size={14} className="text-gray-500 dark:text-gray-400 animate-pulse" />
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Saving...</span>
          </div>
        )}

        <div className="flex bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-1 pointer-events-auto">
          <button onClick={() => switchMode('flow')} className={`flex gap-2 px-3 py-1.5 rounded text-sm ${mode==='flow'?'bg-blue-100 text-blue-600':'text-gray-500'}`}><Workflow size={16}/> Flow</button>
          <button onClick={() => switchMode('mindmap')} className={`flex gap-2 px-3 py-1.5 rounded text-sm ${mode==='mindmap'?'bg-indigo-100 text-indigo-600':'text-gray-500'}`}><Network size={16}/> Map</button>
        </div>
      </div>

      <GraphCanvasLayer nodes={nodes} edges={edges} transform={transform} mode={mode} selectedEdgeId={interact.selectedEdgeId} connectionDraft={interact.connectionDraft} transitionDuration={500} isSimulating={isSimulating} isDraggingNode={!!interact.draggingNodeId} onEdgeSelect={(e, id) => interact.setSelectedEdgeId(id)} />
      
      <GraphNodeLayer nodes={nodes} transform={transform} selectedNodeIds={interact.selectedNodeIds} draggingNodeId={interact.draggingNodeId} connectionDraft={interact.connectionDraft} validationErrors={validationErrors} isSimulating={isSimulating} transitionDuration={500} incomingConnectionsMap={incomingMap}
        onNodeMouseDown={interact.startNodeDrag} onNodeDoubleClick={(e, n) => { e.stopPropagation(); setEditingNode(n.id); }} onHandleMouseDown={handleHandleDown} onHandleMouseUp={handleHandleUp}
        onContextMenu={(e, id) => { e.preventDefault(); e.stopPropagation(); setCtxMenu({x:e.clientX, y:e.clientY, worldPos:{x:0,y:0}, type:'node', nodeId:id}); }} />
      
      {contextMenu && <ContextMenu position={{x:contextMenu.x, y:contextMenu.y}} mode={mode} onClose={()=>setCtxMenu(null)} type={contextMenu.type} onDeleteNode={()=>{if(contextMenu.nodeId) removeNodes([contextMenu.nodeId])}} onEditNode={()=>{if(contextMenu.nodeId) setEditingNode(contextMenu.nodeId)}} onAddNode={(t, l) => addNode({id: generateId(), type:t, label:l, position:contextMenu.worldPos, width:256, height:100, inputs:0, outputs:0})} />}
      
      {editingNode && <EditNodeModal node={nodes.find(n=>n.id===editingNode)!} isOpen={!!editingNode} onClose={()=>setEditingNode(null)} 
        onSave={(id, l, t, d) => { 
            const def = BLOCK_REGISTRY[t]; 
            updateNodeData(id, { 
              label: l, type: t, data: d,
              inputs: def?.connectors.left, outputs: def?.connectors.right 
            }); 
        }} 
      />}
      
      <GraphControls isDark={isDark} toggleTheme={toggleTheme} isSimulating={isSimulating} canRunSimulation={isValid} toggleSimulation={()=>setIsSimulating(p=>!p)} validationErrors={validationErrors} canUndo={canUndo} canRedo={canRedo} onUndo={undo} onRedo={redo} onZoomIn={()=>zoom(0.1)} onZoomOut={()=>zoom(-0.1)} onResetView={reset} 
      onAutoLayout={()=> { pushSnapshot(); updateNodes(() => calculateAutoLayout(nodes, edges, mode)); reset(); }} getNodeLabel={id=>nodes.find(n=>n.id===id)?.label||''} onUpload={()=>{}} onDownload={()=>{}} currentBgColor={null} onBgColorChange={()=>{}} />
    </div>
  );
};