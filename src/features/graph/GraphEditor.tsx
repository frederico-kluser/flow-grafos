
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
import { getThemeColor } from './config/themes';

// Types
import { Position, HandleSide, NodeData, FlowProject, EdgeData, ConnectionDraft } from './types';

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
import { GraphToolbar } from '../../components/molecules/GraphToolbar';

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
  const { currentTheme, changeTheme } = useTheme();
  const { language, changeLanguage, t } = useLanguage();
  
  const { mode } = useGraphMode({ nodes, edges, viewport: transform, loadGraph, setTransform });
  const { isValid, validationErrors } = useGraphValidation(nodes, edges);

  // --- LOCAL UI STATE ---
  const [editingNode, setEditingNode] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number, y: number, worldPos: Position, type: 'canvas'|'node', nodeId?: string } | null>(null);
  const [customBgColor, setCustomBgColor] = useState<string | null>(null);
  const [isAIProcessing, setIsAIProcessing] = useState(false);
  
  // Tour & Onboarding State
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [tourStepIndex, setTourStepIndex] = useState(0);
  const [postTourGlow, setPostTourGlow] = useState(false);
  
  const [isSimulating, setIsSimulating] = useState(false);
  
  // Used to prevent repeated scrambling in tour
  const hasScrambledRef = useRef(false);
  const dragStartSnapshotRef = useRef<{ nodes: NodeData[], edges: EdgeData[] } | null>(null);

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
    volume: 50,
    opacity: 50,
    isActive: false
  });

  // References for async operations (AI)
  const nodesRef = useRef(nodes);
  const edgesRef = useRef(edges);
  nodesRef.current = nodes;
  edgesRef.current = edges;

  // --- PERSISTENCE HOOK ---
  const { 
    isLoaded, isSaving, handleDownload, currentProjectId, currentProjectName, projectsList,
    createNewProject, renameProject, handleSelectProject, handleDeleteProject
  } = useGraphPersistence({
    nodes, edges, transform, mode: 'mindmap', loadGraph, setTransform, customBgColor
  });

  useEffect(() => {}, [isLoaded]); // Sync effect

  // --- INTERACTIONS HOOK (HANDLES PAN, ZOOM, SELECT, DRAG) ---
  const handleDragStart = useCallback(() => {
    dragStartSnapshotRef.current = { nodes, edges };
  }, [nodes, edges]);

  const handleDragEnd = useCallback(() => {
    if (dragStartSnapshotRef.current) {
        pushSnapshot(dragStartSnapshotRef.current);
        dragStartSnapshotRef.current = null;
    }
  }, [pushSnapshot]);

  const interact = useGraphInteractions({ 
    transform, pan, zoom, updateNodes, nodes,
    onDragStart: handleDragStart, 
    onDragEnd: handleDragEnd    
  });

  // --- SHORTCUTS HOOK ---
  useGraphShortcuts({
    nodes, edges,
    selectedNodeIds: interact.selectedNodeIds,
    selectedEdgeId: interact.selectedEdgeId,
    removeNodes, removeEdge, addNode, addEdge, updateNodes, undo, redo, canUndo, canRedo,
    clearSelection: () => {
        interact.setSelectedNodeIds(new Set());
        interact.setSelectedEdgeId(null);
    },
    setSelectedNodeIds: interact.setSelectedNodeIds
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
        if (!seenTour && projectsList.length <= 1) {
           setTimeout(() => setIsTourOpen(true), 1000);
        }
    }
  }, [isLoaded, projectsList.length]);

  const handleTourComplete = () => {
    setIsTourOpen(false);
    localStorage.setItem('tutorial_completed', 'true');
    loadGraph({
        id: currentProjectId || generateId(),
        version: '1.0.0',
        metadata: { name: 'My First Map', createdAt: Date.now(), lastModified: Date.now() },
        mode: 'mindmap',
        viewport: { x: 0, y: 0, zoom: 1 }, 
        nodes: [], edges: []
    });
    setTransform({ x: 0, y: 0, zoom: 1 });
    setPostTourGlow(true);
    if (projectsList.length <= 1) {
       setTimeout(() => setNameModal({ isOpen: true, type: 'tutorial' }), 500);
    }
  };

  const handleTourSkip = () => {
    setIsTourOpen(false);
    localStorage.setItem('tutorial_completed', 'true');
  };

  // --- TOUR LOGIC ---
  useEffect(() => {
    if (isTourOpen && tourStepIndex === 2 && nodes.length > 0) {
        const timer = setTimeout(() => { setTourStepIndex(3); }, 800);
        return () => clearTimeout(timer);
    }
    if (isTourOpen && tourStepIndex === 3 && (nodes.length > 1 || edges.length > 0)) {
        const timer = setTimeout(() => { setTourStepIndex(4); }, 800);
        return () => clearTimeout(timer);
    }
    // STEP 5: Scramble for Auto-Layout Demo
    if (isTourOpen && tourStepIndex === 5 && !hasScrambledRef.current) {
        hasScrambledRef.current = true;
        pushSnapshot();
        
        // Define clean slate: Root + 3 Children
        const rootId = generateId();
        const ids = [generateId(), generateId(), generateId()];
        const cx = window.innerWidth / 2 - 128;
        const cy = window.innerHeight / 2 - 50;

        const demoNodes: NodeData[] = [
            { id: rootId, type: 'mindmap_node', label: 'Central Idea', position: { x: cx, y: cy }, width: 256, height: 100, handles: {top:1,bottom:1,left:1,right:1}, inputs:0, outputs:0, color: '#6366f1' },
            { id: ids[0], type: 'mindmap_node', label: 'Concept A', position: { x: cx, y: cy }, width: 256, height: 100, handles: {top:1,bottom:1,left:1,right:1}, inputs:0, outputs:0, color: '#ec4899' },
            { id: ids[1], type: 'mindmap_node', label: 'Concept B', position: { x: cx, y: cy }, width: 256, height: 100, handles: {top:1,bottom:1,left:1,right:1}, inputs:0, outputs:0, color: '#10b981' },
            { id: ids[2], type: 'mindmap_node', label: 'Concept C', position: { x: cx, y: cy }, width: 256, height: 100, handles: {top:1,bottom:1,left:1,right:1}, inputs:0, outputs:0, color: '#f59e0b' },
        ];

        // Randomly scramble positions around center
        const scrambled = demoNodes.map(n => ({
            ...n,
            position: { 
                x: cx + (Math.random() * 600 - 300), 
                y: cy + (Math.random() * 400 - 200) 
            }
        }));

        // Connect all children to root
        const demoEdges: EdgeData[] = ids.map(childId => ({
            id: generateId(),
            source: rootId,
            target: childId,
            sourceHandle: 0,
            targetHandle: 0,
            sourceHandleSide: 'right',
            targetHandleSide: 'left',
            collapsed: false
        }));

        // Load new graph state, replacing whatever was there
        loadGraph({ 
            id: currentProjectId || 'tour-demo', 
            version: '1.0.0', 
            metadata: { name: 'Tour Demo', createdAt: Date.now(), lastModified: Date.now() }, 
            mode: 'mindmap', 
            viewport: transform, 
            nodes: scrambled, 
            edges: demoEdges 
        });
    }
  }, [nodes.length, edges.length, isTourOpen, tourStepIndex, loadGraph, pushSnapshot, transform, currentProjectId]);

  // --- HANDLERS ---
  const handleAutoLayoutClick = () => {
    pushSnapshot(); 
    updateNodes(() => calculateAutoLayout(nodes, edges, 'mindmap')); 
    reset(); 
    if (isTourOpen && tourStepIndex === 5) setTimeout(() => setTourStepIndex(6), 800);
  };

  const handleUndoClick = () => {
    undo();
    if (isTourOpen && tourStepIndex === 6) setTimeout(() => setTourStepIndex(7), 500);
  };

  const handleRedoClick = () => {
    redo();
    if (isTourOpen && tourStepIndex === 7) setTimeout(() => setTourStepIndex(8), 500);
  };

  const handleNameModalConfirm = (name: string) => {
    if (nameModal.type === 'create') createNewProject(name);
    else if (nameModal.type === 'rename' || nameModal.type === 'tutorial') {
      if (currentProjectId) renameProject(currentProjectId, name);
    }
    setNameModal({ ...nameModal, isOpen: false });
  };

  const handleApplyAIOption = async (option: AIPlanOption): Promise<AIInteractiveResponse | null> => {
      setIsAIProcessing(true);
      const currentNodes = [...nodesRef.current];
      const placeholderIds = currentNodes.filter(n => n.id === 'root' || n.label === 'Central Topic').map(n => n.id);
      let mergedNodes = currentNodes.filter(n => !placeholderIds.includes(n.id));
      let mergedEdges = [...edgesRef.current].filter(e => !placeholderIds.includes(e.source) && !placeholderIds.includes(e.target));
      option.nodes.forEach(nn => { mergedNodes.push(nn); });
      option.edges.forEach(ne => { mergedEdges.push(ne); });
      const laidOutNodes = calculateAutoLayout(mergedNodes, mergedEdges, 'mindmap');
      pushSnapshot();
      loadGraph({ id: currentProjectId || generateId(), version: "1.0.0", metadata: { name: "AI Updated", createdAt: Date.now(), lastModified: Date.now() }, mode: 'mindmap', viewport: transform, nodes: laidOutNodes, edges: mergedEdges, config: { backgroundColor: customBgColor } });
      setIsAIProcessing(false);
      return null; 
  };

  const createConnectedNode = useCallback((parentId: string, parentSide: HandleSide, parentIdx: number, positionOverride?: Position) => {
    const parentNode = nodes.find(n => n.id === parentId);
    if (!parentNode) return;
    if (edges.some(e => e.target === parentId && e.collapsed)) {
        const inc = edges.find(e => e.target === parentId);
        if(inc) toggleEdgeCollapse(inc.id);
    }

    let newPos = positionOverride || findSmartPosition(nodes, parentNode, parentSide);
    let targetSide: HandleSide = 'left';
    if (!positionOverride) {
        switch(parentSide) { case 'right': targetSide='left'; break; case 'left': targetSide='right'; break; case 'bottom': targetSide='top'; break; case 'top': targetSide='bottom'; break; }
    } else {
        const dx = newPos.x - parentNode.position.x;
        targetSide = dx > 0 ? 'left' : 'right';
    }

    const newNodeId = generateId();
    addNode({ id: newNodeId, type: 'mindmap_node', label: 'New Topic', position: newPos, width: 256, height: 100, handles: { top: 1, bottom: 1, left: 1, right: 1 }, inputs: 0, outputs: 0, color: parentNode.color });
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
      interact.handleMouseUp(e); // Pass event
  }, [interact, transform, createConnectedNode]);

  const handleCanvasDoubleClick = useCallback((e: React.MouseEvent) => {
    if (isTourOpen && tourStepIndex === 2 && nodes.length >= 1) return;
    const worldPos = screenToWorld({ x: e.clientX, y: e.clientY }, transform);
    addNode({ id: generateId(), type: 'mindmap_node', label: 'Floating Topic', position: { x: snapToGrid(worldPos.x), y: snapToGrid(worldPos.y) }, width: 256, height: 100, inputs: 0, outputs: 0, handles: { top: 1, bottom: 1, left: 1, right: 1 }, color: '#6366f1' });
  }, [addNode, transform, isTourOpen, tourStepIndex, nodes.length]);

  const handleLofiMenuOpen = useCallback(() => {
    if (isTourOpen && tourStepIndex === 9) {
       setTourStepIndex(10);
    }
  }, [isTourOpen, tourStepIndex]);

  const handleUpload = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        const { isValid, error } = validateFlowProject(json);
        if (!isValid) {
          alert(`Error loading file: ${error}`);
          return;
        }
        const project = json as FlowProject;
        loadGraph(project);
        setTransform(project.viewport);
        if (project.config?.backgroundColor) {
            setCustomBgColor(project.config.backgroundColor);
        }
      } catch (err) {
        console.error(err);
        alert("Failed to parse JSON file.");
      }
    };
    reader.readAsText(file);
  }, [loadGraph, setTransform]);

  const themeHex = getThemeColor(currentTheme);
  const baseColor = customBgColor || themeHex;

  const tourSteps: TourStep[] = useMemo(() => [
    { id: 'language-selection', targetId: 'center', title: t('tour_language_title') || "Select Language", description: t('tour_language_desc') || "Choose your preferred language", waitForAction: true },
    { targetId: 'center', title: t('tour_step1_title'), description: t('tour_step1_desc') },
    { targetId: 'canvas-area', title: t('tour_step2_title'), description: t('tour_step2_desc'), waitForAction: true, position: 'left-fixed', hideClose: true },
    { targetId: nodes[0] ? `node-${nodes[0].id}` : 'canvas-area', title: t('tour_connect_title'), description: t('tour_connect_desc'), position: 'right', waitForAction: true },
    { targetId: 'tour-ai', title: t('tour_step3_title'), description: t('tour_step3_desc'), position: 'top', preventInteraction: true },
    { targetId: 'tour-auto-layout', title: t('tour_layout_title'), description: t('tour_layout_desc'), position: 'left', waitForAction: true },
    { targetId: 'tour-undo', title: "Undo", description: "Undo actions.", position: 'left', waitForAction: true },
    { targetId: 'tour-redo', title: "Redo", description: "Redo actions.", position: 'left', waitForAction: true },
    { targetId: 'tour-controls', title: t('tour_step4_title'), description: t('tour_step4_desc'), position: 'left', preventInteraction: true },
    { targetId: 'tour-lofi', title: t('tour_step_lofi_title'), description: t('tour_step_lofi_desc'), position: 'left', waitForAction: true },
    { targetId: 'lofi-content', title: t('tour_step_lofi_title'), description: t('tour_lofi_content_desc'), position: 'left' },
  ], [t, language, nodes]);

  // --- PDF EXPORT MOCK ---
  const handleExportPDF = () => { setTimeout(() => window.print(), 100); };
  const handleAIGenerate = async (prompt: string) => generateMindMapStructure(prompt, nodesRef.current, edgesRef.current, language);

  if (!isLoaded) return <div className="w-full h-screen flex items-center justify-center bg-canvas text-secondary">Loading Workspace...</div>;

  return (
    <div ref={containerRef} className="relative w-full h-screen overflow-hidden outline-none touch-none"
      onWheel={(e) => { e.preventDefault(); if (e.ctrlKey) pan(-e.deltaX, -e.deltaY); else zoom(-e.deltaY * 0.001, {x:e.clientX,y:e.clientY}); }}
      onMouseDown={interact.handleMouseDown} onMouseMove={interact.handleMouseMove} onMouseUp={handleCanvasMouseUp}
      onDoubleClick={handleCanvasDoubleClick}
      onTouchStart={interact.handleTouchStart} onTouchMove={interact.handleTouchMove} onTouchEnd={interact.handleTouchEnd}
      onContextMenu={(e) => { e.preventDefault(); setContextMenu({x:e.clientX, y:e.clientY, worldPos: screenToWorld({x:e.clientX, y:e.clientY}, transform), type:'canvas'}); }} tabIndex={0}>
      
      {showLofi && <BackgroundVideo sourceType={lofiSettings.sourceType} videoId={lofiSettings.videoId} localUrl={lofiSettings.localUrl} volume={lofiSettings.volume} isPlaying={lofiSettings.isActive} />}
      <BackgroundGrid transform={transform} bgOpacity={showLofi && lofiSettings.isActive ? (lofiSettings.opacity / 100) : 1} baseColor={baseColor} />
      <GraphToolbar />

      <div className="project-manager no-print">
        <ProjectManager currentProjectId={currentProjectId} currentProjectName={currentProjectName} projects={projectsList} onSelectProject={handleSelectProject} onRequestNewProject={() => setNameModal({ isOpen: true, type: 'create' })} onRenameProject={() => setNameModal({ isOpen: true, type: 'rename' })} onDeleteProject={handleDeleteProject} isSaving={isSaving} />
      </div>

      <ProjectNameModal isOpen={nameModal.isOpen} type={nameModal.type} initialValue={nameModal.type === 'create' ? '' : currentProjectName} onClose={() => setNameModal({ ...nameModal, isOpen: false })} onConfirm={handleNameModalConfirm} t={t} />

      <div className="absolute top-6 right-6 z-50 flex items-center gap-2 no-print">
        <div className="flex bg-surface rounded-lg p-1 shadow-md border border-border pointer-events-auto">
            {showLofi && <div id="tour-lofi" className="lofi-menu">
                <LofiMenu settings={lofiSettings} onUpdate={(s) => { setLofiSettings(s); if (isTourOpen && tourStepIndex === 9) handleLofiMenuOpen(); }} onMenuOpen={handleLofiMenuOpen} t={t} />
            </div>}
            {showLofi && <div className="w-px bg-border mx-1 my-1"></div>}
            <button onClick={() => { const l = ['en', 'pt', 'es'] as const; changeLanguage(l[(l.indexOf(language) + 1) % l.length]); }} className="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium text-secondary hover:bg-surface-hover hover:text-primary transition-all uppercase"><Globe size={16} /> {language}</button>
            <div className="w-px bg-border mx-1 my-1"></div>
            <button onClick={() => setIsTourOpen(true)} className="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium text-secondary hover:bg-surface-hover hover:text-accent transition-all"><CircleHelp size={18} /></button>
        </div>
      </div>

      <GraphCanvasLayer nodes={nodes} visibleEdges={visibleEdges} transform={transform} mode={mode} selectedEdgeId={interact.selectedEdgeId} connectionDraft={interact.connectionDraft} transitionDuration={500} isSimulating={isSimulating} isDraggingNode={!!interact.draggingNodeId} onEdgeSelect={(e, id) => interact.setSelectedEdgeId(id)} onToggleCollapse={toggleEdgeCollapse} onEdgeDelete={removeEdge} />
      
      <GraphNodeLayer nodes={visibleNodes} transform={transform} selectedNodeIds={interact.selectedNodeIds} draggingNodeId={interact.draggingNodeId} connectionDraft={interact.connectionDraft} validationErrors={validationErrors} isSimulating={isSimulating} transitionDuration={500} incomingConnectionsMap={incomingMap} onNodeMouseDown={interact.startNodeDrag} onNodeDoubleClick={(e, n) => { e.stopPropagation(); setEditingNode(n.id); }} onHandleMouseDown={handleHandleDown} onHandleMouseUp={handleHandleUp} onContextMenu={(e, id) => { e.preventDefault(); e.stopPropagation(); setContextMenu({x:e.clientX, y:e.clientY, worldPos:{x:0,y:0}, type:'node', nodeId:id}); }} />
      
      {/* SELECTION BOX OVERLAY */}
      {interact.selectionBox && (
        <div 
            className="absolute border border-blue-500 bg-blue-500/10 pointer-events-none z-[100]"
            style={{
                transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.zoom})`,
                left: Math.min(interact.selectionBox.startX, interact.selectionBox.currentX),
                top: Math.min(interact.selectionBox.startY, interact.selectionBox.currentY),
                width: Math.abs(interact.selectionBox.currentX - interact.selectionBox.startX),
                height: Math.abs(interact.selectionBox.currentY - interact.selectionBox.startY),
                transformOrigin: 'top left' 
            }}
        />
      )}

      <div className="ai-assistant no-print">
        <AIAssistant onGenerate={handleAIGenerate} isProcessing={isAIProcessing} onApplyOption={handleApplyAIOption} t={t} isGlowing={postTourGlow} onStopGlow={() => setPostTourGlow(false)} />
      </div>

      {contextMenu && <><div className="absolute inset-0 z-40 context-menu" onMouseDown={(e) => { e.stopPropagation(); setContextMenu(null); }} /><ContextMenu t={t} position={{x:contextMenu.x, y:contextMenu.y}} mode={mode} onClose={()=>setContextMenu(null)} type={contextMenu.type} onDeleteNode={()=>{if(contextMenu.nodeId) removeNodes([contextMenu.nodeId])}} onEditNode={()=>{if(contextMenu.nodeId) setEditingNode(contextMenu.nodeId)}} onAddNode={(t, l) => addNode({id: generateId(), type:t, label:l, position:contextMenu.worldPos, width:256, height:100, inputs:0, outputs:0})} onColorChange={(color) => { if(contextMenu.nodeId) updateNodeData(contextMenu.nodeId, { color }); }} /></>}
      
      {editingNode && <div className="modal-overlay"><EditNodeModal t={t} node={nodes.find(n=>n.id===editingNode)!} isOpen={!!editingNode} onClose={()=>setEditingNode(null)} onSave={(id, l, t, d, c) => { const def = BLOCK_REGISTRY[t]; updateNodeData(id, { label: l, type: t, data: d, color: c, inputs: def?.connectors.left, outputs: def?.connectors.right }); }} /></div>}
      
      <GraphControls currentTheme={currentTheme} changeTheme={changeTheme} showLofi={showLofi} toggleLofi={() => setShowLofi(prev => !prev)} canUndo={canUndo} canRedo={canRedo} onUndo={handleUndoClick} onRedo={handleRedoClick} onZoomIn={()=>zoom(0.1)} onZoomOut={()=>zoom(-0.1)} onResetView={reset} onAutoLayout={handleAutoLayoutClick} onExportPDF={handleExportPDF} onUpload={handleUpload} onDownload={handleDownload} currentBgColor={customBgColor} onBgColorChange={setCustomBgColor} currentLanguage={language} onLanguageChange={changeLanguage} t={t} />

      <div className="tour-overlay no-print">
        <OnboardingTour steps={tourSteps} isOpen={isTourOpen} currentStepIndex={tourStepIndex} onStepChange={setTourStepIndex} onComplete={handleTourComplete} onSkip={handleTourSkip} t={t} currentLanguage={language} onLanguageChange={changeLanguage} />
      </div>
    </div>
  );
};
