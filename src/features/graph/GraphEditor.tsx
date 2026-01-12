import React, { useRef, useState, useCallback, useMemo, useEffect } from 'react';
import { Save } from 'lucide-react';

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
import { validateFlowProject } from '../../utils/validation';

import { Position, HandleSide, NodeData, EdgeData, FlowProject } from './types';
import { BackgroundGrid } from '../../components/BackgroundGrid';
import { ContextMenu } from '../../components/organisms/ContextMenu';
import { EditNodeModal } from '../../components/organisms/EditNodeModal';
import { GraphControls } from '../../components/molecules/GraphControls';
import { GraphCanvasLayer } from './components/layers/GraphCanvasLayer';
import { GraphNodeLayer } from './components/layers/GraphNodeLayer';
import { screenToWorld, snapToGrid } from '../../shared/utils/geometry';

// AI Integration
import { AIAssistant } from '../../components/organisms/AIAssistant';
import { generateMindMapStructure } from '../ai/gemini';

export const GraphEditor: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // State
  const { nodes, edges, updateNodes, updateNodeData, addEdge, removeEdge, removeNodes, addNode, loadGraph, undo, redo, pushSnapshot, canUndo, canRedo } = useGraphState();
  const { transform, pan, zoom, reset, setTransform } = useViewport();
  const { isDark, toggleTheme } = useTheme();
  // Mode is always 'mindmap' now
  const { mode } = useGraphMode({ nodes, edges, viewport: transform, loadGraph, setTransform });
  const { isValid, validationErrors } = useGraphValidation(nodes, edges);

  const [isSimulating, setIsSimulating] = useState(false);
  const [editingNode, setEditingNode] = useState<string | null>(null);
  const [contextMenu, setCtxMenu] = useState<{ x: number, y: number, worldPos: Position, type: 'canvas'|'node', nodeId?: string } | null>(null);
  const [customBgColor, setCustomBgColor] = useState<string | null>(null);
  
  // AI State
  const [isAIProcessing, setIsAIProcessing] = useState(false);
  const [aiApprovalMode, setAIApprovalMode] = useState(false);
  const [preAIState, setPreAIState] = useState<{ nodes: NodeData[], edges: EdgeData[] } | null>(null);

  // Loading State
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const interact = useGraphInteractions({ transform, pan, zoom, updateNodes, nodes });
  
  // --- PERSISTENCE: LOAD ON MOUNT ---
  useEffect(() => {
    const init = async () => {
      const savedProject = await loadProjectFromDB();
      if (savedProject) {
        loadGraph(savedProject);
        setTransform(savedProject.viewport);
        if (savedProject.config?.backgroundColor) setCustomBgColor(savedProject.config.backgroundColor);
      }
      setIsLoaded(true);
    };
    init();
  }, [loadGraph, setTransform]);

  // --- PERSISTENCE: AUTO-SAVE ---
  useEffect(() => {
    if (!isLoaded) return; 

    const saveData = async () => {
      setIsSaving(true);
      const project: FlowProject = {
        version: "1.0.0",
        metadata: { name: "AutoSave", createdAt: Date.now(), lastModified: Date.now() },
        viewport: transform,
        nodes,
        edges,
        mode: 'mindmap',
        config: { backgroundColor: customBgColor }
      };
      await saveProjectToDB(project);
      setTimeout(() => setIsSaving(false), 500);
    };

    const debounce = setTimeout(saveData, 1000); 
    return () => clearTimeout(debounce);

  }, [nodes, edges, transform, isLoaded, customBgColor]);

  // --- AI HANDLER ---
  const handleAIGenerate = async (prompt: string) => {
    setIsAIProcessing(true);
    try {
        setPreAIState({ nodes, edges });
        const result = await generateMindMapStructure(prompt, nodes, edges);
        const laidOutNodes = calculateAutoLayout(result.nodes, result.edges, 'mindmap');
        
        loadGraph({
            version: "1.0.0",
            metadata: { name: "AI Preview", createdAt: 0, lastModified: 0 },
            mode: 'mindmap',
            viewport: transform,
            nodes: laidOutNodes,
            edges: result.edges,
            config: { backgroundColor: customBgColor }
        });
        
        const centerNode = laidOutNodes[0];
        if (centerNode) {
            setTransform({ x: window.innerWidth/2 - centerNode.position.x * transform.zoom, y: window.innerHeight/2 - centerNode.position.y * transform.zoom, zoom: transform.zoom });
        }
        setAIApprovalMode(true);
    } catch (error) {
        alert("AI Generation failed. Check console or API Key.");
        console.error(error);
    } finally {
        setIsAIProcessing(false);
    }
  };

  const handleAIApprove = () => {
    setAIApprovalMode(false);
    setPreAIState(null);
    pushSnapshot();
  };

  const handleAIDiscard = () => {
    if (preAIState) {
        loadGraph({
            version: "1.0.0",
            metadata: { name: "Restored", createdAt: 0, lastModified: 0 },
            mode: 'mindmap',
            viewport: transform,
            nodes: preAIState.nodes,
            edges: preAIState.edges,
            config: { backgroundColor: customBgColor }
        });
    }
    setAIApprovalMode(false);
    setPreAIState(null);
  };

  // --- HANDLERS: FILE I/O ---
  const handleDownload = useCallback(() => {
    const project: FlowProject = {
      version: "1.0.0",
      metadata: { name: "Mind Map Project", createdAt: Date.now(), lastModified: Date.now() },
      viewport: transform, nodes, edges, mode: 'mindmap',
      config: { backgroundColor: customBgColor }
    };
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(project, null, 2));
    const a = document.createElement('a');
    a.href = dataStr;
    a.download = `mindmap-${generateId()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }, [nodes, edges, transform, customBgColor]);

  const handleUpload = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        const { isValid, error } = validateFlowProject(json);
        
        if (!isValid) {
          alert(`Error loading file: ${error}`);
          return;
        }

        const project = json as FlowProject;
        await saveProjectToDB(project);
        loadGraph(project);
        setTransform(project.viewport);
        if (project.config?.backgroundColor) {
            setCustomBgColor(project.config.backgroundColor);
        } else {
            setCustomBgColor(null);
        }
      } catch (err) {
        console.error(err);
        alert("Failed to parse JSON file.");
      }
    };
    reader.readAsText(file);
  }, [loadGraph, setTransform]);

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
    const inheritedColor = parentNode.color;
    
    addNode({
        id: newNodeId, type: 'mindmap_node', label: 'New Topic', position: newPos, width: 256, height: 100,
        handles: { top: 1, bottom: 1, left: 1, right: 1 }, inputs: 0, outputs: 0,
        color: inheritedColor 
    });
    
    addEdge({ source: parentId, sourceHandle: parentIdx, sourceHandleSide: parentSide }, newNodeId, 0, targetSide);
  }, [nodes, edges, addNode, addEdge]);

  // --- Handlers ---
  const handleHandleDown = useCallback((e: React.MouseEvent, nodeId: string, idx: number, side: HandleSide) => {
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;
    const count = 1; // Always 1 for now in MindMap or check config
    const pos = getHandlePosition(node, side, idx, count || 0);
    
    interact.setConnectionDraft({ 
        sourceNodeId: nodeId, sourceHandleIndex: idx, sourceSide: side, currentPosition: pos, 
        startType: 'source' // Universal in MindMap
    });
  }, [nodes, interact]);

  const handleHandleUp = useCallback((e: React.MouseEvent, nodeId: string, idx: number, side: HandleSide) => {
    e.stopPropagation();
    const draft = interact.connectionDraft;
    if (!draft) return;
    
    if (draft.sourceNodeId !== nodeId) {
      addEdge(draft, nodeId, idx, side);
    } else {
       createConnectedNode(nodeId, side, idx); 
    }
    interact.setConnectionDraft(null);
  }, [interact, addEdge, createConnectedNode]);

  const handleCanvasMouseUp = useCallback((e: React.MouseEvent) => {
      if (interact.connectionDraft) {
          const worldPos = screenToWorld({x: e.clientX, y: e.clientY}, transform);
          createConnectedNode(interact.connectionDraft.sourceNodeId, interact.connectionDraft.sourceSide, interact.connectionDraft.sourceHandleIndex, { x: snapToGrid(worldPos.x), y: snapToGrid(worldPos.y) });
      }
      interact.handleMouseUp((id, start, end) => { if(Math.abs(start.x-end.x)>1 || Math.abs(start.y-end.y)>1) pushSnapshot(); });
  }, [interact, transform, createConnectedNode, pushSnapshot]);

  const incomingMap = useMemo(() => { const m = new Map(); edges.forEach(e => m.set(e.target, true)); return m; }, [edges]);

  if (!isLoaded) {
      return <div className="w-full h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 text-gray-400">Loading Workspace...</div>;
  }

  return (
    <div ref={containerRef} className="relative w-full h-screen overflow-hidden bg-gray-50 dark:bg-gray-950 outline-none touch-none"
      onWheel={(e) => { 
          e.preventDefault(); 
          if (e.ctrlKey) {
             pan(-e.deltaX, -e.deltaY);
          } else {
             zoom(-e.deltaY * 0.001, {x:e.clientX,y:e.clientY});
          }
      }}
      onMouseDown={interact.handleMouseDown} 
      onMouseMove={interact.handleMouseMove} 
      onMouseUp={handleCanvasMouseUp}
      onTouchStart={interact.handleTouchStart}
      onTouchMove={interact.handleTouchMove}
      onTouchEnd={interact.handleTouchEnd}
      onContextMenu={(e) => { e.preventDefault(); setCtxMenu({x:e.clientX, y:e.clientY, worldPos: screenToWorld({x:e.clientX, y:e.clientY}, transform), type:'canvas'}); }} tabIndex={0}>
      
      <BackgroundGrid transform={transform} isDark={isDark} customColor={customBgColor} />
      
      {/* Top Bar with Saving Indicator */}
      <div className="absolute top-6 right-6 z-50 flex items-center gap-3 pointer-events-none">
        {isSaving && (
          <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur px-3 py-1.5 rounded-full border border-gray-200 dark:border-gray-700 shadow-sm flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
            <Save size={14} className="text-gray-500 dark:text-gray-400 animate-pulse" />
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Saving...</span>
          </div>
        )}
      </div>

      <GraphCanvasLayer nodes={nodes} edges={edges} transform={transform} mode={mode} selectedEdgeId={interact.selectedEdgeId} connectionDraft={interact.connectionDraft} transitionDuration={500} isSimulating={isSimulating} isDraggingNode={!!interact.draggingNodeId} onEdgeSelect={(e, id) => interact.setSelectedEdgeId(id)} />
      
      <GraphNodeLayer nodes={nodes} transform={transform} selectedNodeIds={interact.selectedNodeIds} draggingNodeId={interact.draggingNodeId} connectionDraft={interact.connectionDraft} validationErrors={validationErrors} isSimulating={isSimulating} transitionDuration={500} incomingConnectionsMap={incomingMap}
        onNodeMouseDown={interact.startNodeDrag} onNodeDoubleClick={(e, n) => { e.stopPropagation(); setEditingNode(n.id); }} onHandleMouseDown={handleHandleDown} onHandleMouseUp={handleHandleUp}
        onContextMenu={(e, id) => { e.preventDefault(); e.stopPropagation(); setCtxMenu({x:e.clientX, y:e.clientY, worldPos:{x:0,y:0}, type:'node', nodeId:id}); }} />
      
      <AIAssistant 
          onGenerate={handleAIGenerate} 
          isProcessing={isAIProcessing}
          approvalMode={aiApprovalMode}
          onApprove={handleAIApprove}
          onDiscard={handleAIDiscard}
      />

      {contextMenu && (
        <>
            <div className="absolute inset-0 z-40" onMouseDown={(e) => { e.stopPropagation(); setCtxMenu(null); }} onTouchStart={(e) => { e.stopPropagation(); setCtxMenu(null); }} />
            <ContextMenu 
                position={{x:contextMenu.x, y:contextMenu.y}} 
                mode={mode} 
                onClose={()=>setCtxMenu(null)} 
                type={contextMenu.type} 
                onDeleteNode={()=>{if(contextMenu.nodeId) removeNodes([contextMenu.nodeId])}} 
                onEditNode={()=>{if(contextMenu.nodeId) setEditingNode(contextMenu.nodeId)}} 
                onAddNode={(t, l) => addNode({id: generateId(), type:t, label:l, position:contextMenu.worldPos, width:256, height:100, inputs:0, outputs:0})} 
                onColorChange={(color) => { if(contextMenu.nodeId) updateNodeData(contextMenu.nodeId, { color }); }}
            />
        </>
      )}
      
      {editingNode && <EditNodeModal node={nodes.find(n=>n.id===editingNode)!} isOpen={!!editingNode} onClose={()=>setEditingNode(null)} 
        onSave={(id, l, t, d, c) => { 
            const def = BLOCK_REGISTRY[t]; 
            updateNodeData(id, { 
              label: l, type: t, data: d, color: c,
              inputs: def?.connectors.left, outputs: def?.connectors.right 
            }); 
        }} 
      />}
      
      <GraphControls isDark={isDark} toggleTheme={toggleTheme} isSimulating={isSimulating} canRunSimulation={isValid} toggleSimulation={()=>setIsSimulating(p=>!p)} validationErrors={validationErrors} canUndo={canUndo} canRedo={canRedo} onUndo={undo} onRedo={redo} onZoomIn={()=>zoom(0.1)} onZoomOut={()=>zoom(-0.1)} onResetView={reset} 
      onAutoLayout={()=> { pushSnapshot(); updateNodes(() => calculateAutoLayout(nodes, edges, 'mindmap')); reset(); }} getNodeLabel={id=>nodes.find(n=>n.id===id)?.label||''} onUpload={handleUpload} onDownload={handleDownload} currentBgColor={customBgColor} onBgColorChange={setCustomBgColor} />
    </div>
  );
};