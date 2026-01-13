import React, { useRef, useState, useCallback, useMemo, useEffect } from 'react';
import { CircleHelp, Globe } from 'lucide-react';

// Hooks & Logic
import { useGraphState } from './hooks/use-graph-state';
import { useGraphMode } from './hooks/use-graph-mode';
import { useGraphInteractions } from './hooks/use-graph-interactions';
import { useGraphPersistence } from './hooks/use-graph-persistence';
import { useGraphShortcuts } from './hooks/use-graph-shortcuts';
import { useViewport } from '../../hooks/useViewport';
import { useTheme } from '../../hooks/useTheme';
import { useGraphValidation } from '../../hooks/useGraphValidation';
import { useLanguage } from '../../hooks/useLanguage';

// Utils
import { generateId } from '../../shared/utils/id-generator';
import { calculateAutoLayout } from './utils/auto-layout';
import { BLOCK_REGISTRY } from './config/blocks';
import { getHandlePosition } from './utils/layout';
import { getGraphVisibility } from './utils/visibility';
import { validateFlowProject } from '../../utils/validation';
import { screenToWorld, snapToGrid } from '../../shared/utils/geometry';
import { findSmartPosition } from './layout/mindmap-algorithm';
import { saveProjectToDB } from '../../shared/utils/persistence';

// Types
import { Position, HandleSide, NodeData, FlowProject } from './types';

// Components
import { BackgroundGrid } from '../../components/BackgroundGrid';
import { ContextMenu } from '../../components/organisms/ContextMenu';
import { EditNodeModal } from '../../components/organisms/EditNodeModal';
import { GraphControls } from '../../components/molecules/GraphControls';
import { GraphCanvasLayer } from './components/layers/GraphCanvasLayer';
import { GraphNodeLayer } from './components/layers/GraphNodeLayer';
import { AIAssistant } from '../../components/organisms/AIAssistant';
import { OnboardingTour, TourStep } from '../../components/organisms/OnboardingTour';
import { ProjectManager } from '../../components/molecules/ProjectManager';
import { ProjectNameModal } from '../../components/organisms/ProjectNameModal';
import { LofiMenu, LofiSettings } from '../../components/molecules/LofiMenu';
import { BackgroundVideo } from '../../components/atoms/BackgroundVideo';

// AI Integration
import { generateMindMapStructure, AIInteractiveResponse, AIPlanOption } from '../ai/gemini';

export const GraphEditor: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // --- STATE MANAGEMENT ---
  const { 
    nodes, edges, updateNodes, updateNodeData, addEdge, removeEdge, toggleEdgeCollapse,
    removeNodes, addNode, loadGraph, undo, redo, pushSnapshot, canUndo, canRedo 
  } = useGraphState();

  const { transform, pan, zoom, reset, setTransform } = useViewport();
  const { isDark, toggleTheme } = useTheme();
  const { language, changeLanguage, t } = useLanguage();
  
  // Note: Mode is currently fixed to 'mindmap' but architecture allows expansion
  const { mode } = useGraphMode({ nodes, edges, viewport: transform, loadGraph, setTransform });
  const { isValid, validationErrors } = useGraphValidation(nodes, edges);

  // --- LOCAL UI STATE ---
  const [isSimulating, setIsSimulating] = useState(false);
  const [editingNode, setEditingNode] = useState<string | null>(null);
  const [contextMenu, setCtxMenu] = useState<{ x: number, y: number, worldPos: Position, type: 'canvas'|'node', nodeId?: string } | null>(null);
  const [customBgColor, setCustomBgColor] = useState<string | null>(null);
  const [isAIProcessing, setIsAIProcessing] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState(false);
  
  // Project Naming State
  const [nameModal, setNameModal] = useState<{ isOpen: boolean, type: 'create'|'rename'|'tutorial' }>({ isOpen: false, type: 'create' });

  // --- LO-FI MODE STATE ---
  const [showLofi, setShowLofi] = useState(true);
  const [lofiSettings, setLofiSettings] = useState<LofiSettings>({
    sourceType: 'youtube',
    url: 'https://www.youtube.com/watch?v=CBSlu_VMS9U', // Lofi Girl Radio
    videoId: 'CBSlu_VMS9U',
    localUrl: null,
    localFileName: null,
    volume: 50, // Default 50%
    opacity: 50, // Default 50%
    isActive: false
  });

  // References for async operations (AI)
  const nodesRef = useRef(nodes);
  const edgesRef = useRef(edges);
  nodesRef.current = nodes;
  edgesRef.current = edges;

  // --- PERSISTENCE HOOK ---
  const { 
    isLoaded, 
    isSaving, 
    handleDownload, 
    currentProjectId, 
    currentProjectName,
    projectsList,
    createNewProject,
    renameProject,
    handleSelectProject,
    handleDeleteProject
  } = useGraphPersistence({
    nodes, edges, transform, mode: 'mindmap', loadGraph, setTransform, customBgColor
  });

  // Updates custom background if loaded project had one
  useEffect(() => {
    // This could be moved inside the persistence hook callback if we refactored customBgColor 
    // to be part of a global config store, but for now we sync it here.
    // (Simplification for this refactor step)
  }, [isLoaded]);

  // --- INTERACTIONS HOOK ---
  // Handles Panning, Zooming, Dragging Nodes, Creating Connections
  const interact = useGraphInteractions({ transform, pan, zoom, updateNodes, nodes });

  // --- SHORTCUTS HOOK ---
  // Handles Delete, Undo, Redo
  useGraphShortcuts({
    selectedNodeIds: interact.selectedNodeIds,
    selectedEdgeId: interact.selectedEdgeId,
    removeNodes,
    removeEdge,
    undo,
    redo,
    canUndo,
    canRedo,
    clearSelection: () => {
        interact.setSelectedNodeIds(new Set());
        interact.setSelectedEdgeId(null);
    }
  });

  // --- VISIBILITY CALCULATION ---
  const { visibleNodes, visibleEdges } = useMemo(() => {
    return getGraphVisibility(nodes, edges);
  }, [nodes, edges]);

  const incomingMap = useMemo(() => { 
      const m = new Map(); 
      visibleEdges.forEach(e => m.set(e.target, true)); 
      return m; 
  }, [visibleEdges]);

  // --- TOUR INIT ---
  useEffect(() => {
    if (isLoaded) {
        const seenTour = localStorage.getItem('tutorial_completed');
        // Only show tour if not seen AND no projects exist (except the default one we just made)
        // If projectsList > 1, user knows what they are doing.
        if (!seenTour && projectsList.length <= 1) {
           setTimeout(() => setIsTourOpen(true), 1000);
        }
    }
  }, [isLoaded, projectsList.length]);

  const handleTourComplete = () => {
    setIsTourOpen(false);
    localStorage.setItem('tutorial_completed', 'true');
    // If it's the first time, prompt for project name
    if (projectsList.length <= 1) {
       setNameModal({ isOpen: true, type: 'tutorial' });
    }
  };

  // --- PROJECT NAMING HANDLERS ---
  const handleNameModalConfirm = (name: string) => {
    if (nameModal.type === 'create') {
      createNewProject(name);
    } else if (nameModal.type === 'rename' || nameModal.type === 'tutorial') {
      if (currentProjectId) {
        renameProject(currentProjectId, name);
      }
    }
    setNameModal({ ...nameModal, isOpen: false });
  };

  const tourSteps: TourStep[] = useMemo(() => [
    { targetId: 'center', title: t('tour_step1_title'), description: t('tour_step1_desc') },
    { targetId: 'root', title: t('tour_step2_title'), description: t('tour_step2_desc') },
    { targetId: 'tour-ai', title: t('tour_step3_title'), description: t('tour_step3_desc'), position: 'top' },
    { targetId: 'tour-controls', title: t('tour_step4_title'), description: t('tour_step4_desc'), position: 'left' },
    { targetId: 'tour-lofi', title: t('tour_step_lofi_title'), description: t('tour_step_lofi_desc'), position: 'bottom' },
  ], [t]);

  // --- AI HANDLERS ---
  const handleAIGenerate = async (prompt: string): Promise<AIInteractiveResponse | null> => {
    setIsAIProcessing(true);
    try {
        return await generateMindMapStructure(prompt, nodesRef.current, edgesRef.current, language);
    } catch (error) {
        alert("AI Generation failed. Check API Key.");
        console.error(error);
        return null;
    } finally {
        setIsAIProcessing(false);
    }
  };

  const handleApplyAIOption = async (option: AIPlanOption): Promise<AIInteractiveResponse | null> => {
      setIsAIProcessing(true);
      
      const currentNodes = [...nodesRef.current];
      const placeholderIds = currentNodes
        .filter(n => n.id === 'root' || n.label === 'Central Topic' || n.label === 'Tópico Central')
        .map(n => n.id);

      let mergedNodes = currentNodes.filter(n => !placeholderIds.includes(n.id));
      let mergedEdges = [...edgesRef.current].filter(e => !placeholderIds.includes(e.source) && !placeholderIds.includes(e.target));

      option.nodes.forEach(nn => {
          const exists = mergedNodes.findIndex(n => n.id === nn.id);
          if (exists === -1) mergedNodes.push(nn);
          else mergedNodes[exists] = { ...mergedNodes[exists], ...nn };
      });

      option.edges.forEach(ne => {
          const exists = mergedEdges.some(e => e.source === ne.source && e.target === ne.target);
          if (!exists) mergedEdges.push(ne);
      });

      const laidOutNodes = calculateAutoLayout(mergedNodes, mergedEdges, 'mindmap');

      pushSnapshot();
      loadGraph({
          id: currentProjectId || generateId(),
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

  // --- FILE UPLOAD ---
  const handleUpload = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        const { isValid, error } = validateFlowProject(json);
        if (!isValid) { alert(`Error: ${error}`); return; }
        
        const project = json as FlowProject;
        // Assign a new ID to avoid conflict with existing browser projects unless explicitly intended
        // But if user wants to "restore" a project, they might want to overwrite.
        // For safety, we generate a new ID on import to treat it as a copy.
        project.id = generateId(); 
        
        await saveProjectToDB(project);
        loadGraph(project);
        setTransform(project.viewport);
        if (project.config?.backgroundColor) setCustomBgColor(project.config.backgroundColor);
        else setCustomBgColor(null);
      } catch (err) { console.error(err); alert("Failed to parse JSON file."); }
    };
    reader.readAsText(file);
  }, [loadGraph, setTransform]);

  // --- NODE CREATION HELPERS ---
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
        newPos = findSmartPosition(nodes, parentNode, parentSide);
        switch(parentSide) {
            case 'right': targetSide = 'left'; break;
            case 'left': targetSide = 'right'; break;
            case 'bottom': targetSide = 'top'; break;
            case 'top': targetSide = 'bottom'; break;
        }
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


  if (!isLoaded) return <div className="w-full h-screen flex items-center justify-center bg-[#f8f8f2] dark:bg-[#282a36] text-gray-400">Loading Workspace...</div>;

  return (
    <div ref={containerRef} className="relative w-full h-screen overflow-hidden bg-[#f8f8f2] dark:bg-[#282a36] outline-none touch-none"
      onWheel={(e) => { e.preventDefault(); if (e.ctrlKey) pan(-e.deltaX, -e.deltaY); else zoom(-e.deltaY * 0.001, {x:e.clientX,y:e.clientY}); }}
      onMouseDown={interact.handleMouseDown} onMouseMove={interact.handleMouseMove} onMouseUp={handleCanvasMouseUp}
      onTouchStart={interact.handleTouchStart} onTouchMove={interact.handleTouchMove} onTouchEnd={interact.handleTouchEnd}
      onContextMenu={(e) => { e.preventDefault(); setCtxMenu({x:e.clientX, y:e.clientY, worldPos: screenToWorld({x:e.clientX, y:e.clientY}, transform), type:'canvas'}); }} tabIndex={0}>
      
      {/* Background Layer: Video (z-0) then Grid with Transparency */}
      {showLofi && (
        <BackgroundVideo 
            sourceType={lofiSettings.sourceType}
            videoId={lofiSettings.videoId}
            localUrl={lofiSettings.localUrl}
            volume={lofiSettings.volume} 
            isPlaying={lofiSettings.isActive} 
        />
      )}
      
      <BackgroundGrid 
        transform={transform} 
        isDark={isDark} 
        customColor={customBgColor} 
        bgOpacity={showLofi && lofiSettings.isActive ? (lofiSettings.opacity / 100) : 1} 
      />
      
      {/* Project Manager (Top Left) */}
      <ProjectManager 
        currentProjectId={currentProjectId}
        currentProjectName={currentProjectName}
        projects={projectsList}
        onSelectProject={handleSelectProject}
        onRequestNewProject={() => setNameModal({ isOpen: true, type: 'create' })}
        onRenameProject={() => setNameModal({ isOpen: true, type: 'rename' })}
        onDeleteProject={handleDeleteProject}
        isSaving={isSaving}
      />

      {/* Project Naming Modal */}
      <ProjectNameModal 
        isOpen={nameModal.isOpen}
        type={nameModal.type}
        initialValue={nameModal.type === 'create' ? '' : currentProjectName}
        onClose={() => setNameModal({ ...nameModal, isOpen: false })}
        onConfirm={handleNameModalConfirm}
        t={t}
      />

      {/* Top Right Controls */}
      <div className="absolute top-6 right-6 z-50 flex items-center gap-2">
        <div className="flex bg-white dark:bg-gray-800 rounded-lg p-1 shadow-md border border-gray-200 dark:border-gray-700 pointer-events-auto">
            {/* Lofi Menu Integrated Here */}
            {showLofi && <div id="tour-lofi"><LofiMenu settings={lofiSettings} onUpdate={setLofiSettings} t={t} /></div>}
            
            {showLofi && <div className="w-px bg-gray-200 dark:bg-gray-700 mx-1 my-1"></div>}
            
            <button onClick={() => { const l = ['en', 'pt', 'es'] as const; changeLanguage(l[(l.indexOf(language) + 1) % l.length]); }} className="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all uppercase" title="Change Language">
                <Globe size={16} /> {language}
            </button>
            <div className="w-px bg-gray-200 dark:bg-gray-700 mx-1 my-1"></div>
            <button onClick={() => setIsTourOpen(true)} className="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium text-gray-500 dark:text-gray-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all" title="Start Tutorial">
                <CircleHelp size={18} />
            </button>
        </div>
      </div>

      <GraphCanvasLayer 
        nodes={nodes} visibleEdges={visibleEdges} transform={transform} mode={mode} 
        selectedEdgeId={interact.selectedEdgeId} connectionDraft={interact.connectionDraft} 
        transitionDuration={500} isSimulating={isSimulating} isDraggingNode={!!interact.draggingNodeId} 
        onEdgeSelect={(e, id) => interact.setSelectedEdgeId(id)} onToggleCollapse={toggleEdgeCollapse} 
        onEdgeDelete={removeEdge}
      />
      
      <GraphNodeLayer 
        nodes={visibleNodes} transform={transform} selectedNodeIds={interact.selectedNodeIds} 
        draggingNodeId={interact.draggingNodeId} connectionDraft={interact.connectionDraft} 
        validationErrors={validationErrors} isSimulating={isSimulating} transitionDuration={500} 
        incomingConnectionsMap={incomingMap} onNodeMouseDown={interact.startNodeDrag} 
        onNodeDoubleClick={(e, n) => { e.stopPropagation(); setEditingNode(n.id); }} 
        onHandleMouseDown={handleHandleDown} onHandleMouseUp={handleHandleUp} 
        onContextMenu={(e, id) => { e.preventDefault(); e.stopPropagation(); setCtxMenu({x:e.clientX, y:e.clientY, worldPos:{x:0,y:0}, type:'node', nodeId:id}); }} 
      />
      
      <AIAssistant onGenerate={handleAIGenerate} isProcessing={isAIProcessing} onApplyOption={handleApplyAIOption} t={t} />

      {contextMenu && <><div className="absolute inset-0 z-40" onMouseDown={(e) => { e.stopPropagation(); setCtxMenu(null); }} /><ContextMenu t={t} position={{x:contextMenu.x, y:contextMenu.y}} mode={mode} onClose={()=>setCtxMenu(null)} type={contextMenu.type} onDeleteNode={()=>{if(contextMenu.nodeId) removeNodes([contextMenu.nodeId])}} onEditNode={()=>{if(contextMenu.nodeId) setEditingNode(contextMenu.nodeId)}} onAddNode={(t, l) => addNode({id: generateId(), type:t, label:l, position:contextMenu.worldPos, width:256, height:100, inputs:0, outputs:0})} onColorChange={(color) => { if(contextMenu.nodeId) updateNodeData(contextMenu.nodeId, { color }); }} /></>}
      
      {editingNode && <EditNodeModal t={t} node={nodes.find(n=>n.id===editingNode)!} isOpen={!!editingNode} onClose={()=>setEditingNode(null)} onSave={(id, l, t, d, c) => { const def = BLOCK_REGISTRY[t]; updateNodeData(id, { label: l, type: t, data: d, color: c, inputs: def?.connectors.left, outputs: def?.connectors.right }); }} />}
      
      <GraphControls 
        isDark={isDark} toggleTheme={toggleTheme} 
        showLofi={showLofi} toggleLofi={() => setShowLofi(prev => !prev)}
        isSimulating={isSimulating} canRunSimulation={isValid} 
        toggleSimulation={()=>setIsSimulating(p=>!p)} validationErrors={validationErrors} 
        canUndo={canUndo} canRedo={canRedo} onUndo={undo} onRedo={redo} 
        onZoomIn={()=>zoom(0.1)} onZoomOut={()=>zoom(-0.1)} onResetView={reset} 
        onAutoLayout={()=> { pushSnapshot(); updateNodes(() => calculateAutoLayout(nodes, edges, 'mindmap')); reset(); }} 
        getNodeLabel={id=>nodes.find(n=>n.id===id)?.label||''} onUpload={handleUpload} onDownload={handleDownload} 
        currentBgColor={customBgColor} onBgColorChange={setCustomBgColor} currentLanguage={language} onLanguageChange={changeLanguage} t={t}
      />

      <OnboardingTour steps={tourSteps} isOpen={isTourOpen} onComplete={handleTourComplete} onSkip={handleTourComplete} t={t} currentLanguage={language} onLanguageChange={changeLanguage} />
    </div>
  );
};