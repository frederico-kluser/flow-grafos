import { NodeData, EdgeData, EditorMode } from '../types';
import { NODE_WIDTH } from '../../../shared/constants/layout';

// PCB/Flow Constants
const FLOW_HORIZONTAL_PITCH = 300; 
const FLOW_VERTICAL_PITCH = 180;   
const GRID_SNAP = 20;

// Mind Map Constants
const MIN_HORIZONTAL_GAP = 450; 
const MIN_VERTICAL_GAP = 300;    
const SIBLING_MARGIN = 90; 

/**
 * Main Entry Point. Switches algorithm based on Mode.
 */
export const calculateAutoLayout = (nodes: NodeData[], edges: EdgeData[], mode: EditorMode): NodeData[] => {
  if (nodes.length === 0) return [];

  if (mode === 'mindmap') {
    return calculateMindMapLayout(nodes, edges);
  } else {
    return calculateFlowLayout(nodes, edges);
  }
};

/**
 * --- ALGORITHM 1: MIND MAP (4-Directional) ---
 * Respects Top/Bottom/Left/Right handles and dynamically sizes layout to avoid overlaps.
 */
const calculateMindMapLayout = (nodes: NodeData[], edges: EdgeData[]): NodeData[] => {
  // Pre-process connections
  const connections: Record<string, { target: string, side: string }[]> = {};
  const inDegree: Record<string, number> = {};
  
  nodes.forEach(n => { 
      connections[n.id] = []; 
      inDegree[n.id] = 0; 
  });

  edges.forEach(e => {
    if (connections[e.source]) {
      const side = e.sourceHandleSide || 'right';
      connections[e.source].push({ target: e.target, side });
      inDegree[e.target] = (inDegree[e.target] || 0) + 1;
    }
  });

  const roots = nodes.filter(n => inDegree[n.id] === 0);
  const rootQueue = roots.length > 0 ? roots : [nodes[0]];
  
  const newPositions: Record<string, { x: number, y: number }> = {};
  
  // Store computed dimensions for each subtree
  // w: The horizontal space the subtree occupies (relevant for Top/Bottom stacking)
  // h: The vertical space the subtree occupies (relevant for Left/Right stacking)
  const subtreeSizes: Record<string, { w: number, h: number }> = {};

  /**
   * 1. Calculate Subtree Sizes (Bottom-Up)
   */
  const calcSize = (nodeId: string): { w: number, h: number } => {
    // Avoid cycles
    if (subtreeSizes[nodeId]) return subtreeSizes[nodeId];
    
    // Default size just to return something for cycles, though we overwrite later
    subtreeSizes[nodeId] = { w: NODE_WIDTH + SIBLING_MARGIN, h: 100 + SIBLING_MARGIN }; 

    const nodeConns = connections[nodeId] || [];
    const node = nodes.find(n => n.id === nodeId);
    const selfW = (node?.width || NODE_WIDTH) + SIBLING_MARGIN;
    const selfH = (node?.height || 100) + SIBLING_MARGIN;

    if (nodeConns.length === 0) {
      const size = { w: selfW, h: selfH };
      subtreeSizes[nodeId] = size;
      return size;
    }

    // Recurse first
    nodeConns.forEach(c => calcSize(c.target));

    // Group
    const right = nodeConns.filter(c => c.side === 'right');
    const left = nodeConns.filter(c => c.side === 'left');
    const top = nodeConns.filter(c => c.side === 'top');
    const bottom = nodeConns.filter(c => c.side === 'bottom');

    // Calculate stack dimensions
    // For Right/Left groups, we stack vertically, so we sum Heights.
    const rightStackH = right.reduce((acc, c) => acc + subtreeSizes[c.target].h, 0);
    const leftStackH = left.reduce((acc, c) => acc + subtreeSizes[c.target].h, 0);
    
    // For Top/Bottom groups, we stack horizontally, so we sum Widths.
    const topStackW = top.reduce((acc, c) => acc + subtreeSizes[c.target].w, 0);
    const bottomStackW = bottom.reduce((acc, c) => acc + subtreeSizes[c.target].w, 0);

    // Effective Dimensions of this tree
    // Height = Max(Self, RightStack, LeftStack). 
    // Width = Max(Self, TopStack, BottomStack).
    // This creates a bounding box that ensures enough space is reserved in parent layouts.

    const maxSideStackH = Math.max(selfH, rightStackH, leftStackH);
    const maxVertStackW = Math.max(selfW, topStackW, bottomStackW);

    const finalSize = { w: maxVertStackW, h: maxSideStackH };
    subtreeSizes[nodeId] = finalSize;
    return finalSize;
  };

  /**
   * 2. Assign Positions (Top-Down)
   */
  const assignPositions = (nodeId: string, x: number, y: number) => {
    if (newPositions[nodeId]) return;
    newPositions[nodeId] = { x, y };

    const nodeConns = connections[nodeId] || [];
    if (nodeConns.length === 0) return;
    
    const selfSize = subtreeSizes[nodeId]; // This is the tree size
    const node = nodes.find(n => n.id === nodeId);
    const nodeH = node?.height || 100;
    const nodeW = node?.width || 256;

    // Groups
    const right = nodeConns.filter(c => c.side === 'right');
    const left = nodeConns.filter(c => c.side === 'left');
    const top = nodeConns.filter(c => c.side === 'top');
    const bottom = nodeConns.filter(c => c.side === 'bottom');

    // --- RIGHT CHILDREN (Vertical Stack) ---
    if (right.length > 0) {
        const totalH = right.reduce((acc, c) => acc + subtreeSizes[c.target].h, 0);
        let startY = y - (totalH / 2);
        
        // Dynamic Gap: Ensure we clear the node's own width + some of the top/bottom branches if they exist
        const gap = Math.max(MIN_HORIZONTAL_GAP, (selfSize.w / 2) + 75);

        right.forEach(c => {
            const childSz = subtreeSizes[c.target];
            const childY = startY + (childSz.h / 2);
            assignPositions(c.target, x + gap, childY);
            startY += childSz.h;
        });
    }

    // --- LEFT CHILDREN (Vertical Stack) ---
    if (left.length > 0) {
        const totalH = left.reduce((acc, c) => acc + subtreeSizes[c.target].h, 0);
        let startY = y - (totalH / 2);
        const gap = Math.max(MIN_HORIZONTAL_GAP, (selfSize.w / 2) + 75);

        left.forEach(c => {
            const childSz = subtreeSizes[c.target];
            const childY = startY + (childSz.h / 2);
            assignPositions(c.target, x - gap, childY);
            startY += childSz.h;
        });
    }

    // --- TOP CHILDREN (Horizontal Stack) ---
    if (top.length > 0) {
        const totalW = top.reduce((acc, c) => acc + subtreeSizes[c.target].w, 0);
        let startX = x - (totalW / 2);
        // Dynamic Gap: Clear the node's height + side branches
        const gap = Math.max(MIN_VERTICAL_GAP, (selfSize.h / 2) + 75);

        top.forEach(c => {
            const childSz = subtreeSizes[c.target];
            const childX = startX + (childSz.w / 2);
            assignPositions(c.target, childX, y - gap);
            startX += childSz.w;
        });
    }

    // --- BOTTOM CHILDREN (Horizontal Stack) ---
    if (bottom.length > 0) {
        const totalW = bottom.reduce((acc, c) => acc + subtreeSizes[c.target].w, 0);
        let startX = x - (totalW / 2);
        const gap = Math.max(MIN_VERTICAL_GAP, (selfSize.h / 2) + 75);

        bottom.forEach(c => {
            const childSz = subtreeSizes[c.target];
            const childX = startX + (childSz.w / 2);
            assignPositions(c.target, childX, y + gap);
            startX += childSz.w;
        });
    }
  };

  // --- EXECUTE ---
  let globalYOffset = 0;

  rootQueue.forEach(root => {
    calcSize(root.id);
    const rootSz = subtreeSizes[root.id];
    
    assignPositions(root.id, 0, globalYOffset);

    // Offset for next disconnected tree
    globalYOffset += rootSz.h + 250;
  });

  // Apply positions with snapping
  return nodes.map(n => {
    const pos = newPositions[n.id];
    if (pos) {
      return { 
        ...n, 
        position: { 
          x: Math.round(pos.x / GRID_SNAP) * GRID_SNAP + 100, 
          y: Math.round(pos.y / GRID_SNAP) * GRID_SNAP + 300 
        } 
      };
    }
    return n;
  });
};


/**
 * --- ALGORITHM 2: FLOW (Sugiyama / Layered) ---
 * Standard Left-to-Right layout for processes.
 */
const calculateFlowLayout = (nodes: NodeData[], edges: EdgeData[]): NodeData[] => {
  // 1. Build Adjacency Graph & Calculate In-Degrees
  const adj: Record<string, string[]> = {};
  const revAdj: Record<string, string[]> = {};
  const inDegree: Record<string, number> = {};
  
  nodes.forEach(n => {
    adj[n.id] = [];
    revAdj[n.id] = [];
    inDegree[n.id] = 0;
  });

  edges.forEach(e => {
    if (adj[e.source] !== undefined && adj[e.target] !== undefined && e.source !== e.target) {
      adj[e.source].push(e.target);
      revAdj[e.target].push(e.source);
      inDegree[e.target] = (inDegree[e.target] || 0) + 1;
    }
  });

  // 2. Layer Assignment (Longest Path)
  const layers: string[][] = [];
  const visited = new Set<string>();
  let queue = nodes.filter(n => inDegree[n.id] === 0).map(n => n.id);

  let remaining = nodes.length;
  let loopGuard = 0;

  while (visited.size < remaining && loopGuard < remaining * 2) {
    loopGuard++;
    if (queue.length === 0) {
        const unvisited = nodes.filter(n => !visited.has(n.id));
        if (unvisited.length === 0) break;
        unvisited.sort((a, b) => inDegree[a.id] - inDegree[b.id]);
        if (unvisited[0]) queue.push(unvisited[0].id);
    }

    const currentLayer = [...queue];
    layers.push(currentLayer);
    const nextQueue: string[] = [];

    currentLayer.forEach(nodeId => {
      visited.add(nodeId);
      const children = adj[nodeId] || [];
      children.forEach(childId => {
        inDegree[childId]--;
        if (inDegree[childId] <= 0 && !visited.has(childId) && !nextQueue.includes(childId)) {
          nextQueue.push(childId);
        }
      });
    });
    queue = nextQueue;
  }

  // 3. Crossing Minimization (Barycenter)
  const iterations = 8;
  for (let it = 0; it < iterations; it++) {
      // Forward
      for (let i = 1; i < layers.length; i++) {
          const layer = layers[i];
          const prevLayer = layers[i-1];
          const weightedNodes = layer.map((nodeId, originalIndex) => {
              const parents = revAdj[nodeId].filter(p => prevLayer.includes(p));
              if (parents.length === 0) return { id: nodeId, weight: originalIndex };
              const sumIndex = parents.reduce((sum, parentId) => sum + prevLayer.indexOf(parentId), 0);
              return { id: nodeId, weight: sumIndex / parents.length };
          });
          weightedNodes.sort((a, b) => a.weight - b.weight);
          layers[i] = weightedNodes.map(n => n.id);
      }
      // Backward
      for (let i = layers.length - 2; i >= 0; i--) {
          const layer = layers[i];
          const nextLayer = layers[i+1];
          const weightedNodes = layer.map((nodeId, originalIndex) => {
              const children = adj[nodeId].filter(c => nextLayer.includes(c));
              if (children.length === 0) return { id: nodeId, weight: originalIndex };
              const sumIndex = children.reduce((sum, childId) => sum + nextLayer.indexOf(childId), 0);
              return { id: nodeId, weight: sumIndex / children.length };
          });
          weightedNodes.sort((a, b) => a.weight - b.weight);
          layers[i] = weightedNodes.map(n => n.id);
      }
  }

  // 4. Coordinate Assignment
  const newNodes = nodes.map(n => ({ ...n }));
  const layerWidth = NODE_WIDTH + FLOW_HORIZONTAL_PITCH;

  layers.forEach((layerNodes, layerIndex) => {
    const layerHeight = layerNodes.reduce((acc, nid) => {
        const n = nodes.find(x => x.id === nid);
        return acc + Math.max(n?.height || 100, 100) + FLOW_VERTICAL_PITCH;
    }, 0);

    let currentY = -(layerHeight / 2);

    layerNodes.forEach(nodeId => {
      const nodeIndex = newNodes.findIndex(n => n.id === nodeId);
      if (nodeIndex === -1) return;
      const node = newNodes[nodeIndex];
      const rawX = layerIndex * layerWidth;
      const nodeH = Math.max(node.height || 100, 100);

      newNodes[nodeIndex].position = { 
          x: Math.round(rawX / GRID_SNAP) * GRID_SNAP + 100, 
          y: Math.round(currentY / GRID_SNAP) * GRID_SNAP + 300 
      };
      currentY += nodeH + FLOW_VERTICAL_PITCH;
    });
  });

  return newNodes;
};