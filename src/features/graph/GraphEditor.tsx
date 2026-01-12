import React, { useRef, useState, useCallback, useMemo, useEffect } from 'react';
import { Save, Network, Workflow, CircleHelp, Globe } from 'lucide-react';

import { useGraphState } from './hooks/use-graph-state';
import { useGraphMode } from './hooks/use-graph-mode';
import { useGraphInteractions } from './hooks/use-graph-interactions';
import { useViewport } from '../../hooks/useViewport';
import { useTheme } from '../../hooks/useTheme';
import { useGraphValidation } from '../../hooks/useGraphValidation';
import { useLanguage } from '../../hooks/useLanguage';

import { generateId } from '../../shared/utils/id-generator';
import { calculateAutoLayout } from './utils/auto-layout';
import { BLOCK_REGISTRY } from './config/blocks';
import { getHandlePosition } from './utils/layout';
import { getGraphVisibility } from './utils/visibility';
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
import { findSmartPosition } from './layout/mindmap-algorithm';

// AI Integration
import { AIAssistant } from '../../components/organisms/AIAssistant';
import { generateMindMapStructure, AIInteractiveResponse, AIPlanOption } from '../ai/gemini';

// Tour
import { OnboardingTour, TourStep } from '../../components/organisms/OnboardingTour';

export const GraphEditor: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // State
  const { 
    nodes, edges, updateNodes, updateNodeData, addEdge, removeEdge, toggleEdgeCollapse,
    removeNodes, addNode, loadGraph, undo, redo, pushSnapshot, canUndo, canRedo 
  } = useGraphState();

  const { transform, pan, zoom, reset, setTransform } = useViewport();
  const { isDark, toggleTheme } = useTheme();
  const { language, changeLanguage, t } = useLanguage();
  
  const { mode, switchMode, setMode, snapshotSession, clearSessionMemory } = useGraphMode({ nodes, edges, viewport: transform, loadGraph, setTransform });
  const { isValid, validationErrors } = useGraphValidation(nodes, edges);

  const [isSimulating, setIsSimulating] = useState(false);
  const [editingNode, setEditingNode] = useState<string | null>(null);
  const [contextMenu, setCtxMenu] = useState<{ x: number, y: number, worldPos: Position, type: 'canvas'|'node', nodeId?: string } | null>(null);
  const [customBgColor, setCustomBgColor] = useState<string | null>(null);
  
  // AI State
  const [isAIProcessing, setIsAIProcessing] = useState(false);
  
  // Tour State
  const [isTourOpen, setIsTourOpen] = useState(false);
  
  // Use a ref to access latest nodes inside async AI callbacks without dependency cycles
  const nodesRef = useRef(nodes);
  const edgesRef = useRef(edges);
  nodesRef.current = nodes;
  edgesRef.current = edges;

  // Loading State
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const interact = useGraphInteractions({ transform, pan, zoom, updateNodes, nodes });
  
  // --- VISIBILITY CALCULATION ---
  const { visibleNodes, visibleEdges } = useMemo(() => {
    return getGraphVisibility(nodes, edges);
  }, [nodes, edges]);

  const visibleNodeIds = useMemo(() => new Set(visibleNodes.map(n => n.id)), [visibleNodes]);
  const incomingMap = useMemo(() => { const m = new Map(); visibleEdges.forEach(e => m.set(e.target, true)); return m; }, [visibleEdges]);

  // --- PERSISTENCE: LOAD ON MOUNT & CHECK TOUR ---
  useEffect(() => {
    const init = async () => {
      // Load Project
      const savedProject = await loadProjectFromDB();
      if (savedProject) {
        loadGraph(savedProject);
        setTransform(savedProject.viewport);
        if (savedProject.config?.backgroundColor) setCustomBgColor(savedProject.config.backgroundColor);
      } else {
        // Init Default
        const nodeW = 256;
        const nodeH = 100;
        const rootNode: NodeData = {
            id: 'root',
            type: 'mindmap_node',
            label: 'Central Topic',
            position: { x: 0, y: 0 },
            width: nodeW,
            height: nodeH,
            handles: { top: 1, bottom: 1, left: 1, right: 1 },
            inputs: 0, outputs: 0,
            color: '#6366f1'
        };
        const initialView = { x: (window.innerWidth / 2) - (nodeW / 2), y: (window.innerHeight / 2) - (nodeH / 2), zoom: 1 };

        loadGraph({
          version: "1.0.0",
          metadata: { name: "New Mind Map", createdAt: Date.now(), lastModified: Date.now() },
          viewport: initialView,
          nodes: [rootNode],
          edges: [],
          mode: 'mindmap'
        });
        setTransform(initialView);
      }
      setIsLoaded(true);

      // Check Tour Status
      const seenTour = localStorage.getItem('tutorial_completed');
      if (!seenTour) {
        setTimeout(() => setIsTourOpen(true), 1000); // Slight delay for UI settle
      }
    };
    init();
  }, [loadGraph, setTransform]);

  const handleTourComplete = () => {
    setIsTourOpen(false);
    localStorage.setItem('tutorial_completed', 'true');
  };

  // --- TOUR STEPS ---
  const tourSteps: TourStep[] = [
    { targetId: 'center', title: t('tour_step1_title'), description: t('tour_step1_desc') },
    { targetId: 'root', title: t('tour_step2_title'), description: t('tour_step2_desc') }, // 'root' assumes default node exists with id 'root'
    { targetId: 'tour-ai', title: t('tour_step3_title'), description: t('tour_step3_desc'), position: 'top' },
    { targetId: 'tour-controls', title: t('tour_step4_title'), description: t('tour_step4_desc'), position: 'left' },
  ];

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

  // --- SHORTCUTS & KEYBOARD EVENTS ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in an input
      const activeEl = document.activeElement;
      const isInput = activeEl instanceof HTMLInputElement || activeEl instanceof HTMLTextAreaElement || (activeEl instanceof HTMLElement && activeEl.isContentEditable);
      if (isInput) return;

      // DELETE / BACKSPACE
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (interact.selectedNodeIds.size > 0) {
          e.preventDefault();
          removeNodes(Array.from(interact.selectedNodeIds));
          interact.setSelectedNodeIds(new Set());
        }
        if (interact.selectedEdgeId) {
           e.preventDefault();
           removeEdge(interact.selectedEdgeId);
           interact.setSelectedEdgeId(null);
        }
      }

      // UNDO (Ctrl+Z)
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
         e.preventDefault();
         if (canUndo) undo();
      }

      // REDO (Ctrl+Y or Ctrl+Shift+Z)
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'Z'))) {
         e.preventDefault();
         if (canRedo) redo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [interact.selectedNodeIds, interact.selectedEdgeId, removeNodes, removeEdge, canUndo, undo, canRedo, redo, interact]);

  // --- AI HANDLER (INITIAL START) ---
  const handleAIGenerate = async (prompt: string): Promise<AIInteractiveResponse | null> => {
    setIsAIProcessing(true);
    
    try {
        // Pass language explicitly to AI
        const result = await generateMindMapStructure(prompt, nodesRef.current, edgesRef.current, language);
        
        return result;
    } catch (error) {
        alert("AI Generation failed. Check API Key.");
        console.error(error);
        return null;
    } finally {
        setIsAIProcessing(false);
    }
  };

  // --- AI HANDLER (APPLY OPTION - ONE SHOT) ---
  const handleApplyAIOption = async (option: AIPlanOption): Promise<AIInteractiveResponse | null> => {
      setIsAIProcessing(true);

      // 1. Apply Changes to Graph State
      const newNodes = option.nodes;
      const newEdges = option.edges;

      // REMOVE DEFAULT PLACEHOLDER NODES
      const currentNodes = [...nodesRef.current];
      const placeholderIds = currentNodes
        .filter(n => n.id === 'root' || n.label === 'Central Topic' || n.label === 'Tópico Central')
        .map(n => n.id);

      let mergedNodes = currentNodes.filter(n => !placeholderIds.includes(n.id));
      let mergedEdges = [...edgesRef.current].filter(e => !placeholderIds.includes(e.source) && !placeholderIds.includes(e.target));

      newNodes.forEach(nn => {
          const exists = mergedNodes.findIndex(n => n.id === nn.id);
          if (exists === -1) {
              mergedNodes.push(nn);
          } else {
              mergedNodes[exists] = { ...mergedNodes[exists], ...nn };
          }
      });

      newEdges.forEach(ne => {
          const exists = mergedEdges.some(e => e.source === ne.source && e.target === ne.target);
          if (!exists) mergedEdges.push(ne);
      });

      // Auto Layout
      const laidOutNodes = calculateAutoLayout(mergedNodes, mergedEdges, 'mindmap');

      // Update App State
      pushSnapshot();
      loadGraph({
          version: "1.0.0",
          metadata: { name: "AI Updated", createdAt: Date.now(), lastModified: Date.now() },
          mode: 'mindmap',
          viewport: transform,
          nodes: laidOutNodes,
          edges: mergedEdges,
          config: { backgroundColor: customBgColor }
      });

      setIsAIProcessing(false);
      return null; 
  };

  // --- Handlers: File I/O & Creation ---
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
        if (!isValid) { alert(`Error: ${error}`); return; }
        const project = json as FlowProject;
        await saveProjectToDB(project);
        loadGraph(project);
        setTransform(project.viewport);
        if (project.config?.backgroundColor) setCustomBgColor(project.config.backgroundColor);
        else setCustomBgColor(null);
      } catch (err) { console.error(err); alert("Failed to parse JSON file."); }
    };
    reader.readAsText(file);
  }, [loadGraph, setTransform]);

  const createConnectedNode = useCallback((parentId: string, parentSide: HandleSide, parentIdx: number, positionOverride?: Position) => {
    const parentNode = nodes.find(n => n.id === parentId);
    if (!parentNode) return;
    const incomingEdge = edges.find(e => e.target === parentId);
    if (incomingEdge && incomingEdge.collapsed) toggleEdgeCollapse(incomingEdge.id);

    let newPos: Position = { x: 0, y: 0 };
    let targetSide: HandleSide = 'left';

    if (positionOverride) {
        newPos = { ...positionOverride };
        const dx = positionOverride.x - parentNode.position.x;
        const dy = positionOverride.y - parentNode.position.y;
        targetSide = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'left' : 'right') : (dy > 0 ? 'top' : 'bottom');
    } else {
        switch(parentSide) {
            case 'right': targetSide = 'left'; break;
            case 'left': targetSide = 'right'; break;
            case 'bottom': targetSide = 'top'; break;
            case 'top': targetSide = 'bottom'; break;
        }
        newPos = findSmartPosition(nodes, parentNode, parentSide);
    }

    const newNodeId = generateId();
    addNode({
        id: newNodeId, type: 'mindmap_node', label: 'New Topic', position: newPos, width: 256, height: 100,
        handles: { top: 1, bottom: 1, left: 1, right: 1 }, inputs: 0, outputs: 0, color: parentNode.color 
    });
    addEdge({ source: parentId, sourceHandle: parentIdx, sourceHandleSide: parentSide }, newNodeId, 0, targetSide);
  }, [nodes, edges, addNode, addEdge, toggleEdgeCollapse]);

  const handleHandleDown = useCallback((e: React.MouseEvent, nodeId: string, idx: number, side: HandleSide) => {
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;
    const pos = getHandlePosition(node, side, idx, 1);
    interact.setConnectionDraft({ sourceNodeId: nodeId, sourceHandleIndex: idx, sourceSide: side, currentPosition: pos, startType: 'source' });
  }, [nodes, interact]);

  const handleHandleUp = useCallback((e: React.MouseEvent, nodeId: string, idx: number, side: HandleSide) => {
    e.stopPropagation();
    const draft = interact.connectionDraft;
    if (!draft) return;
    if (draft.sourceNodeId !== nodeId) addEdge(draft, nodeId, idx, side);
    else createConnectedNode(nodeId, side, idx); 
    interact.setConnectionDraft(null);
  }, [interact, addEdge, createConnectedNode]);

  const handleCanvasMouseUp = useCallback((e: React.MouseEvent) => {
      if (interact.connectionDraft) {
          const worldPos = screenToWorld({x: e.clientX, y: e.clientY}, transform);
          createConnectedNode(interact.connectionDraft.sourceNodeId, interact.connectionDraft.sourceSide, interact.connectionDraft.sourceHandleIndex, { x: snapToGrid(worldPos.x), y: snapToGrid(worldPos.y) });
      }
      interact.handleMouseUp((id, start, end) => { if(Math.abs(start.x-end.x)>1 || Math.abs(start.y-end.y)>1) pushSnapshot(); });
  }, [interact, transform, createConnectedNode, pushSnapshot]);


  if (!isLoaded) return <div className="w-full h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 text-gray-400">Loading Workspace...</div>;

  return (
    <div ref={containerRef} className="relative w-full h-screen overflow-hidden bg-gray-50 dark:bg-gray-950 outline-none touch-none"
      onWheel={(e) => { e.preventDefault(); if (e.ctrlKey) pan(-e.deltaX, -e.deltaY); else zoom(-e.deltaY * 0.001, {x:e.clientX,y:e.clientY}); }}
      onMouseDown={interact.handleMouseDown} onMouseMove={interact.handleMouseMove} onMouseUp={handleCanvasMouseUp}
      onTouchStart={interact.handleTouchStart} onTouchMove={interact.handleTouchMove} onTouchEnd={interact.handleTouchEnd}
      onContextMenu={(e) => { e.preventDefault(); setCtxMenu({x:e.clientX, y:e.clientY, worldPos: screenToWorld({x:e.clientX, y:e.clientY}, transform), type:'canvas'}); }} tabIndex={0}>
      
      <BackgroundGrid transform={transform} isDark={isDark} customColor={customBgColor} />
      
      {/* Top Right Controls & Toolbar */}
      <div className="absolute top-6 right-6 z-50 flex items-center gap-2">
        {isSaving && <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur px-3 py-1.5 rounded-full border border-gray-200 dark:border-gray-700 shadow-sm flex items-center gap-2 animate-in fade-in mr-2"><Save size={14} className="text-gray-500 animate-pulse" /><span className="text-xs font-medium text-gray-500">Saving...</span></div>}
        
        {/* Main Toolbar */}
        <div className="flex bg-white dark:bg-gray-800 rounded-lg p-1 shadow-md border border-gray-200 dark:border-gray-700 pointer-events-auto">
            {/* Mode Switcher (Mock for now as MindMap is enforced) */}
            <button className="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
              <Network size={16} /> <span>Mind Map</span>
            </button>
            <div className="w-px bg-gray-200 dark:bg-gray-700 mx-1 my-1"></div>
            
            {/* Language Cycler */}
            <button 
                onClick={() => {
                    const langs = ['en', 'pt', 'es'] as const;
                    const next = langs[(langs.indexOf(language) + 1) % langs.length];
                    changeLanguage(next);
                }}
                className="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all uppercase"
                title="Change Language"
            >
                <Globe size={16} /> {language}
            </button>

            <div className="w-px bg-gray-200 dark:bg-gray-700 mx-1 my-1"></div>

            {/* Help / Restart Tour */}
            <button 
                onClick={() => setIsTourOpen(true)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium text-gray-500 dark:text-gray-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all"
                title="Start Tutorial"
            >
                <CircleHelp size={18} />
            </button>
        </div>
      </div>

      <GraphCanvasLayer nodes={nodes} visibleEdges={visibleEdges} transform={transform} mode={mode} selectedEdgeId={interact.selectedEdgeId} connectionDraft={interact.connectionDraft} transitionDuration={500} isSimulating={isSimulating} isDraggingNode={!!interact.draggingNodeId} onEdgeSelect={(e, id) => interact.setSelectedEdgeId(id)} onToggleCollapse={toggleEdgeCollapse} />
      
      <GraphNodeLayer nodes={visibleNodes} transform={transform} selectedNodeIds={interact.selectedNodeIds} draggingNodeId={interact.draggingNodeId} connectionDraft={interact.connectionDraft} validationErrors={validationErrors} isSimulating={isSimulating} transitionDuration={500} incomingConnectionsMap={incomingMap} onNodeMouseDown={interact.startNodeDrag} onNodeDoubleClick={(e, n) => { e.stopPropagation(); setEditingNode(n.id); }} onHandleMouseDown={handleHandleDown} onHandleMouseUp={handleHandleUp} onContextMenu={(e, id) => { e.preventDefault(); e.stopPropagation(); setCtxMenu({x:e.clientX, y:e.clientY, worldPos:{x:0,y:0}, type:'node', nodeId:id}); }} />
      
      <AIAssistant 
          onGenerate={handleAIGenerate} 
          isProcessing={isAIProcessing}
          onApplyOption={handleApplyAIOption}
          t={t} // Pass translation helper
      />

      {contextMenu && <><div className="absolute inset-0 z-40" onMouseDown={(e) => { e.stopPropagation(); setCtxMenu(null); }} /><ContextMenu t={t} position={{x:contextMenu.x, y:contextMenu.y}} mode={mode} onClose={()=>setCtxMenu(null)} type={contextMenu.type} onDeleteNode={()=>{if(contextMenu.nodeId) removeNodes([contextMenu.nodeId])}} onEditNode={()=>{if(contextMenu.nodeId) setEditingNode(contextMenu.nodeId)}} onAddNode={(t, l) => addNode({id: generateId(), type:t, label:l, position:contextMenu.worldPos, width:256, height:100, inputs:0, outputs:0})} onColorChange={(color) => { if(contextMenu.nodeId) updateNodeData(contextMenu.nodeId, { color }); }} /></>}
      
      {editingNode && <EditNodeModal t={t} node={nodes.find(n=>n.id===editingNode)!} isOpen={!!editingNode} onClose={()=>setEditingNode(null)} onSave={(id, l, t, d, c) => { const def = BLOCK_REGISTRY[t]; updateNodeData(id, { label: l, type: t, data: d, color: c, inputs: def?.connectors.left, outputs: def?.connectors.right }); }} />}
      
      <GraphControls 
        isDark={isDark} toggleTheme={toggleTheme} isSimulating={isSimulating} canRunSimulation={isValid} 
        toggleSimulation={()=>setIsSimulating(p=>!p)} validationErrors={validationErrors} 
        canUndo={canUndo} canRedo={canRedo} onUndo={undo} onRedo={redo} 
        onZoomIn={()=>zoom(0.1)} onZoomOut={()=>zoom(-0.1)} onResetView={reset} 
        onAutoLayout={()=> { pushSnapshot(); updateNodes(() => calculateAutoLayout(nodes, edges, 'mindmap')); reset(); }} 
        getNodeLabel={id=>nodes.find(n=>n.id===id)?.label||''} 
        onUpload={handleUpload} onDownload={handleDownload} 
        currentBgColor={customBgColor} onBgColorChange={setCustomBgColor} 
        // Language Props
        currentLanguage={language}
        onLanguageChange={changeLanguage}
        t={t}
      />

      <OnboardingTour 
        steps={tourSteps}
        isOpen={isTourOpen}
        onComplete={handleTourComplete}
        onSkip={handleTourComplete}
        t={t}
        currentLanguage={language}
        onLanguageChange={changeLanguage}
      />
    </div>
  );
};