import { NodeData, EdgeData } from '../types';
import { NODE_WIDTH } from '../../../shared/constants/layout';

// Adjusted for tighter but clean packing
const MIN_HORIZONTAL_GAP = 400; 
const MIN_VERTICAL_GAP = 200;    
const SIBLING_MARGIN = 80; 

/**
 * Calculates layout positions for a radial/4-directional Mind Map.
 */
export const calculateMindMapLayout = (nodes: NodeData[], edges: EdgeData[]): NodeData[] => {
  const connections: Record<string, { target: string, side: string }[]> = {};
  const inDegree: Record<string, number> = {};
  
  nodes.forEach(n => { connections[n.id] = []; inDegree[n.id] = 0; });

  edges.forEach(e => {
    if (connections[e.source]) {
      // Fallback to 'right' if side is missing to prevent loss of nodes in layout
      const side = e.sourceHandleSide || 'right';
      connections[e.source].push({ target: e.target, side });
      inDegree[e.target] = (inDegree[e.target] || 0) + 1;
    }
  });

  const roots = nodes.filter(n => inDegree[n.id] === 0);
  const rootQueue = roots.length > 0 ? roots : [nodes[0]];
  const newPositions: Record<string, { x: number, y: number }> = {};
  const subtreeSizes: Record<string, { w: number, h: number }> = {};

  // Recursive Size Calculation
  const calcSize = (nodeId: string): { w: number, h: number } => {
    if (subtreeSizes[nodeId]) return subtreeSizes[nodeId];
    
    const nodeConns = connections[nodeId] || [];
    const node = nodes.find(n => n.id === nodeId);
    const selfW = (node?.width || NODE_WIDTH) + SIBLING_MARGIN;
    const selfH = (node?.height || 100) + SIBLING_MARGIN;

    if (nodeConns.length === 0) {
      return (subtreeSizes[nodeId] = { w: selfW, h: selfH });
    }

    // Process children first
    nodeConns.forEach(c => calcSize(c.target));

    const right = nodeConns.filter(c => c.side === 'right');
    const left = nodeConns.filter(c => c.side === 'left');
    const top = nodeConns.filter(c => c.side === 'top');
    const bottom = nodeConns.filter(c => c.side === 'bottom');

    const rightStackH = right.reduce((acc, c) => acc + subtreeSizes[c.target].h, 0);
    const leftStackH = left.reduce((acc, c) => acc + subtreeSizes[c.target].h, 0);
    const topStackW = top.reduce((acc, c) => acc + subtreeSizes[c.target].w, 0);
    const bottomStackW = bottom.reduce((acc, c) => acc + subtreeSizes[c.target].w, 0);

    const maxSideStackH = Math.max(selfH, rightStackH, leftStackH);
    const maxVertStackW = Math.max(selfW, topStackW, bottomStackW);

    return (subtreeSizes[nodeId] = { w: maxVertStackW, h: maxSideStackH });
  };

  // Recursive Position Assignment
  const assignPositions = (nodeId: string, x: number, y: number) => {
    if (newPositions[nodeId]) return;
    newPositions[nodeId] = { x, y };
    const selfSize = subtreeSizes[nodeId]; 
    const nodeConns = connections[nodeId] || [];

    const processGroup = (side: string, isVert: boolean, dir: number) => {
      const group = nodeConns.filter(c => c.side === side);
      if (group.length === 0) return;
      
      const totalSize = group.reduce((acc, c) => acc + (isVert ? subtreeSizes[c.target].h : subtreeSizes[c.target].w), 0);
      let start = isVert ? y - (totalSize / 2) : x - (totalSize / 2);
      
      const gap = Math.max(isVert ? MIN_HORIZONTAL_GAP : MIN_VERTICAL_GAP, (isVert ? selfSize.w : selfSize.h) / 2 + 75);

      group.forEach(c => {
        const childSz = subtreeSizes[c.target];
        const childOffset = (isVert ? childSz.h : childSz.w) / 2;
        
        if (isVert) { // Right/Left
            assignPositions(c.target, x + (gap * dir), start + childOffset);
            start += childSz.h;
        } else { // Top/Bottom
            assignPositions(c.target, start + childOffset, y + (gap * dir));
            start += childSz.w;
        }
      });
    };

    processGroup('right', true, 1);
    processGroup('left', true, -1);
    processGroup('bottom', false, 1);
    processGroup('top', false, -1);
  };

  let globalYOffset = 0;
  rootQueue.forEach(root => {
    calcSize(root.id);
    assignPositions(root.id, 0, globalYOffset);
    globalYOffset += subtreeSizes[root.id].h + 200;
  });

  return nodes.map(n => {
    const pos = newPositions[n.id];
    return pos ? { ...n, position: pos } : n;
  });
};