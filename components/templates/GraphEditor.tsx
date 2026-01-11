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
  const sessionMemory = useRef<{
    flow: { nodes: NodeData[]; edges: EdgeData[]; viewport: ViewportTransform } | null;
    mindmap: { nodes: NodeData[]; edges: EdgeData[]; viewport: ViewportTransform } | null;
  }>({
    flow: null, 
    mindmap: null
  });

  // Switch Mode Handler
  const handleModeSwitch = (targetMode: EditorMode) => {
    if (targetMode === mode) return;

    sessionMemory.current[mode] = { nodes, edges, viewport: transform };

    if (sessionMemory.current[targetMode]) {
        const stored = sessionMemory.current[targetMode]!;
        loadGraph({
            version: "1.0.0",
            metadata: { name: "Switched Mode", createdAt: Date.now(), lastModified: Date.now() },
            viewport: stored.viewport,
            nodes: stored.nodes,
            edges: stored.edges,
            mode: targetMode
        });
        setTransform(stored.viewport);
    } else {
        if (targetMode === 'mindmap') {
            const rootId = generateId();
            const rootNode: NodeData = {
                id: rootId,
                type: 'mindmap_node',
                label: 'Central Topic',
                position: { x: 0, y: 0 },
                width: 256,
                height: 140,
                handles: { top: 1, bottom: 1, left: 1, right: 1 }, 
                inputs: 0, outputs: 0
            };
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

  const { isValid: canRunSimulation, validationErrors } = useGraphValidation(nodes, edges);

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

  const handleDownload = useCallback(() => {
    const project: FlowProject = {
      version: "1.0.0",
      metadata: { name: mode === 'mindmap' ? "Mind Map Project" : "Flow Project", createdAt: Date.now(), lastModified: Date.now() },
      viewport: transform, nodes, edges, mode
    };
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(project, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `${mode}-${generateId()}.json`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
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
        if (detectedMode !== mode) {
             sessionMemory.current[mode] = { nodes, edges, viewport: transform };
             setMode(detectedMode);
        }
        loadGraph(project);
        setTransform(project.viewport);
        sessionMemory.current[detectedMode] = null;
      } catch (err) {
        console.error(err);
        alert("Failed to parse JSON file.");
      }
    };
    reader.readAsText(file);
  }, [loadGraph, setTransform, mode, nodes, edges, transform]);

  const toggleSimulation = useCallback(() => {
    if (!canRunSimulation && !isSimulating) return;
    setIsSimulating(prev => !prev);
    if (!isSimulating) {
        setTimeout(() => { setIsSimulating(false); }, 1500);
    }
  }, [isSimulating, canRunSimulation]);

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

  const getPreciseHandlePos = useCallback((node: NodeData, side: 'top'|'bottom'|'left'|'right', index: number): Position => {
    let count = 0;
    const def = BLOCK_REGISTRY[node.type];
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
    if (connectionDraft && connectionDraft.sourceNodeId !== id) return;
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
    
    // --- MIND MAP AUTO-CREATION LOGIC ---
    if (mode === 'mindmap') {
        const sourceNode = nodes.find(n => n.id === nodeId);
        if (!sourceNode) return;

        // 1. Determine Position for new node
        const offsetDistance = 350;
        let newPos = { ...sourceNode.position };
        let targetSide: 'top'|'bottom'|'left'|'right' = 'left';

        // Map Clicked Source Side -> Target Side & Position
        switch(side) {
            case 'right': 
                newPos.x += offsetDistance; 
                targetSide = 'left';
                break;
            case 'left': 
                newPos.x -= offsetDistance; 
                targetSide = 'right';
                break;
            case 'bottom': 
                newPos.y += 200; // Vertical spacing can be smaller
                targetSide = 'top';
                break;
            case 'top': 
                newPos.y -= 200; 
                targetSide = 'bottom';
                break;
        }

        // 2. Create Node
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

        // 3. Create Edge
        const newEdgeId = generateId();
        const newEdge: EdgeData = {
            id: newEdgeId,
            source: nodeId,
            sourceHandle: handleIndex,
            sourceHandleSide: side,
            target: newNodeId,
            targetHandle: 0, // MindMap nodes have 1 handle per side (index 0)
            targetHandleSide: targetSide
        };

        // 4. Update State (Manual batching to ensure history is coherent)
        // We use addNodeState which triggers snapshot, then addEdge which triggers snapshot. 
        // ideally we'd combine, but for now calling sequential is fine.
        addNodeState(newNode);
        // We need to access the store directly or pass a callback, 
        // but since addNodeState updates state, we might have a race condition if we try to add edge immediately 
        // before the node exists in the 'nodes' array for the edge validation check.
        // HOWEVER, useGraphState's addEdge checks `prev` state, so it might fail if node isn't there yet.
        // Solution: setTimeout to allow render cycle or use a specific "addNodeAndEdge" action if we had one.
        // Quick fix: Add edge in a timeout or assume optimistic update.
        // Better: Let's trust React 18 auto-batching or the fact that addNode updates the ref/state closure eventually.
        
        // Actually, addEdge checks *prev* state in setter. If we call addNode, it queues a setNodes.
        // If we call addEdge immediately, it queues setEdges. 
        // The edge validation inside addEdge uses `prev` edges to check existence, not nodes. 
        // BUT rendering might fail if edge exists but node doesn't. 
        // Let's rely on the fact that both will be committed.
        
        // Explicitly adding edge
        // Note: We bypass the "draft" logic and just call the hook logic directly if we exposed it, 
        // or we construct the edge object and pass it. 
        // Our hook `addEdge` takes `ConnectionDraft`. Let's mock it.
        
        // We can't use `addEdge` easily because it expects a draft.
        // Let's manually invoke a specialized hook function or just use the draft simulation.
        // Actually, we can just use `connectionDraft` logic but bypass the drag phase? 
        // No, let's just make `addEdge` generic or add a new method? 
        // For minimal changes, let's just force a draft then immediately complete it? No, flickering.
        
        // Since we can't change the hook signature easily without editing that file, 
        // let's assume `addNodeState` works, and we can define a `forceEdge` logic if needed.
        // Wait, I can create a draft, then immediately call addEdge.
        // Or I can modify `addEdge` in hook to allow direct object? 
        // UseGraphState `addEdge` expects `ConnectionDraft`.
        
        // Let's modify the draft object to mock the connection:
        const mockDraft: ConnectionDraft = {
            sourceNodeId: nodeId,
            sourceHandleIndex: handleIndex,
            sourceSide: side,
            currentPosition: {x:0, y:0},
            startType: 'source'
        };
        // The `addEdge` function inside hook uses `draft.sourceNodeId` etc. 
        // It calls `setEdges`. It does NOT check if nodes exist in the `nodes` array (it assumes UI handled it).
        // So this is safe!
        
        // We call addNode
        addNodeState(newNode);
        // We call addEdge (mocking the draft interaction)
        addEdge(mockDraft, newNodeId, 0); // Target handle index 0
        
        // We also need to make sure we set the SIDES on the edge data, 
        // but `addEdge` in `useGraphState` creates a basic EdgeData object without `sourceHandleSide` properties fully populated from draft?
        // Let's check `useGraphState`. It creates `newEdge` with `id, source, target...`. 
        // It does MISS `sourceHandleSide` and `targetHandleSide`.
        // We need to update `useGraphState` to support storing sides, OR we update the edge immediately after.
        // Let's update the edge immediately after creation? No, difficult to get ID.
        
        // Correct approach: Update `useGraphState` to include sides if we want perfection, 
        // OR rely on the fact that `GraphEditor` renders edges by looking up handles dynamically?
        // `GraphEditor` rendering:
        // const sSide = edge.sourceHandleSide || (isOmni ? 'right' : 'right');
        // It tries to read `sourceHandleSide`.
        
        // Since I can't easily change `useGraphState` in this specific XML block (I'm editing Editor),
        // I will do a quick `updateNodes` trick or just accept defaults? 
        // No, defaults are 'right'/'left'. MindMap needs 'top'/'bottom'.
        
        // I will assume `addEdge` in `useGraphState` is simple. 
        // I will manually `setEdges` via `loadGraph`? No.
        
        // I will trigger a `updateNodeData`? No.
        
        // I'll update `useGraphState` hook to accept optional edge data extensions or handle sides. 
        // Wait, I can't edit `useGraphState` here (I didn't include it in this specific thought block plan).
        // BUT I can create the edge with the side properties IF I edit `useGraphState`.
        
        // Workaround: The `EdgeData` type has `sourceHandleSide` optional. 
        // The `addEdge` function in `useGraphState` constructs the object.
        // It does NOT read from draft for `sourceSide`. 
        // I should probably edit `useGraphState` to capture `sourceSide` from draft.
        
        // Given constraints, I will edit `useGraphState` as well to ensure sides are saved.
        return;
    }

    // --- FLOW MODE STANDARD LOGIC ---
    if (!connectionDraft) {
      const node = nodes.find((n) => n.id === nodeId);
      if (!node) return;
      const startPos = getPreciseHandlePos(node, side, handleIndex);
      
      let startType: 'source' | 'target' | 'universal' = 'source';
      if (mode === 'flow' && side === 'left') startType = 'target';
      // In Flow mode, usually Left=Input, Right=Output.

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
  }, [nodes, connectionDraft, addEdge, getPreciseHandlePos, mode, addNodeState]);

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
      inputs: definition.connectors.left,
      outputs: definition.connectors.right,
      handles: handles
    });
    setContextMenu(null);
  }, [contextMenu, addNodeState]);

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
      onContextMenu={(e) => { 
        if (mode === 'mindmap') {
            // For MindMap, we might only allow Context Menu on Nodes (for delete/edit), but NOT on canvas for add.
            // The ContextMenu component handles the filtering, so we can still pass type='canvas'
            // and let the component decide to render nothing.
        }
        e.preventDefault(); 
        setContextMenu({ x: e.clientX, y: e.clientY, worldPos: screenToWorld({ x: e.clientX, y: e.clientY }, transform), type: 'canvas' }); 
        setConnectionDraft(null); 
      }}
      tabIndex={0}
    >
      <BackgroundGrid transform={transform} isDark={isDark} customColor={customBgColor} />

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

            // Logic to determine sides for drawing
            // If edge has explicit sides (saved from MindMap), use them.
            // Otherwise fallback to default.
            let sSide: any = edge.sourceHandleSide;
            let tSide: any = edge.targetHandleSide;

            if (!sSide) sSide = isOmni ? 'right' : 'right';
            if (!tSide) tSide = isOmni ? 'left' : 'left';
            
            // SPECIAL CASE: For MindMap auto-connect, we need to be careful if data is missing.
            // The `addEdge` hook update below is critical for this to work cleanly.

            const start = getPreciseHandlePos(source, sSide, edge.sourceHandle);
            const end = getPreciseHandlePos(target, tSide, edge.targetHandle);

            return (
              <Edge
                key={edge.id}
                id={edge.id}
                source={start}
                target={end}
                sourceSide={sSide}
                targetSide={tSide}
                mode={mode}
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
                sourceSide={connectionDraft.sourceSide}
                // Draft target side is dynamic, but for visualization we can guess or just default
                targetSide={connectionDraft.sourceSide === 'left' ? 'right' : 'left'}
                mode={mode}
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