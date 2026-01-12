
import { NodeData, EdgeData } from '../types';

// --- Configuration Constants ---
const HORIZONTAL_GAP = 300; // Distance between parent and child (X axis)
const VERTICAL_GAP = 50;    // Minimum distance between sibling nodes (Y axis)
const ROOT_MARGIN = 100;    // Extra space around the central topic

interface TreeNode {
  id: string;
  data: NodeData;
  children: TreeNode[];
  width: number;
  height: number;
  // Layout properties
  subtreeHeight: number; // Total height required for this node and all its descendants
  x: number;
  y: number;
}

/**
 * Calculates a 'smart' position for a new node relative to its parent.
 * This is a pure function used when manually adding nodes via context menu.
 * 
 * @param allNodes - Current list of nodes (not used in current heuristic but kept for collision future-proofing)
 * @param parent - The source node
 * @param side - The side where the new node is being added
 * @returns {x, y} coordinates
 */
export const findSmartPosition = (
  allNodes: NodeData[],
  parent: NodeData,
  side: 'left'|'right'|'top'|'bottom'
): { x: number, y: number } => {
  const dirX = side === 'left' ? -1 : (side === 'right' ? 1 : 0);
  const dirY = side === 'top' ? -1 : (side === 'bottom' ? 1 : 0);
  
  return {
      x: parent.position.x + (dirX * 300) + (dirY === 0 ? 50 : 0),
      y: parent.position.y + (dirY * 200) + (dirX === 0 ? 50 : 0)
  };
};

/**
 * Builds a Tree Structure from flat node/edge arrays.
 * Handles disconnected graphs by finding the most likely root.
 */
const buildTree = (nodes: NodeData[], edges: EdgeData[]): { root: TreeNode | undefined, map: Map<string, TreeNode> } => {
  const map = new Map<string, TreeNode>();
  
  // Initialize map
  nodes.forEach(n => {
    map.set(n.id, {
      id: n.id,
      data: n,
      children: [],
      width: n.width,
      height: n.height,
      subtreeHeight: 0,
      x: 0,
      y: 0
    });
  });

  // Connect children (Edges are directed: Source -> Target)
  edges.forEach(e => {
    const parent = map.get(e.source);
    const child = map.get(e.target);
    if (parent && child) {
      parent.children.push(child);
    }
  });

  // Identify Root
  let root = map.get('root');
  
  if (!root) {
      // Heuristic: Node with no incoming edges is a likely root
      const childrenIds = new Set(edges.map(e => e.target));
      const potentialRoots = nodes.filter(n => !childrenIds.has(n.id));
      
      // Secondary Heuristic: Look for "Central Topic" label
      const candidate = potentialRoots.find(n => n.label.toLowerCase().includes('central')) || potentialRoots[0];
      
      if (candidate) {
          root = map.get(candidate.id);
      }
  }
  
  return { root, map };
};

/**
 * Recursively calculates the vertical space required for each subtree.
 * This is a Bottom-Up pass.
 */
const calculateDimensions = (node: TreeNode) => {
  if (node.children.length === 0) {
    node.subtreeHeight = node.height + VERTICAL_GAP;
    return;
  }

  let childrenTotalHeight = 0;
  node.children.forEach(child => {
    calculateDimensions(child);
    childrenTotalHeight += child.subtreeHeight;
  });

  // The space needed is the max of the node's own height or the stack of its children
  node.subtreeHeight = Math.max(node.height + VERTICAL_GAP, childrenTotalHeight);
};

/**
 * Recursively assigns X/Y coordinates to nodes based on dimensions.
 * This is a Top-Down pass.
 * 
 * @param node - Current tree node
 * @param x - Calculated X position for this node (anchor)
 * @param yCenter - The vertical center point available for this node/subtree
 * @param direction - 1 for Right, -1 for Left (Standard Mind Map flow)
 */
const layoutBranch = (node: TreeNode, x: number, yCenter: number, direction: -1 | 1) => {
  node.x = x;
  node.y = yCenter - (node.height / 2);

  if (node.children.length === 0) return;

  const totalChildrenHeight = node.children.reduce((acc, c) => acc + c.subtreeHeight, 0);
  let currentChildY = yCenter - (totalChildrenHeight / 2);

  node.children.forEach(child => {
    const childCenter = currentChildY + (child.subtreeHeight / 2);
    
    // Position child horizontally spaced from parent
    // If direction is Left (-1), we subtract the gap
    layoutBranch(
      child, 
      x + (direction * HORIZONTAL_GAP), 
      childCenter, 
      direction
    );

    currentChildY += child.subtreeHeight;
  });
};

/**
 * Helper specifically for Left-side layout logic.
 * Ensures nodes grow outwards to the left correctly.
 */
function layoutBranchLeft(node: TreeNode, rightAnchorX: number, yCenter: number) {
     // Align right edge of node to the anchor
     node.x = rightAnchorX - node.width;
     node.y = yCenter - (node.height / 2);
     
     if (node.children.length === 0) return;

     const totalH = node.children.reduce((acc, c) => acc + c.subtreeHeight, 0);
     let curY = yCenter - (totalH / 2);
     
     node.children.forEach(child => {
         const cCenter = curY + (child.subtreeHeight / 2);
         // The child's Right Anchor is this node's Left Edge minus Gap
         layoutBranchLeft(child, node.x - HORIZONTAL_GAP, cCenter);
         curY += child.subtreeHeight;
     });
}

/**
 * Main Layout Algorithm Entry Point.
 * Implements a Balanced Mind Map Layout (Radial-ish).
 * 
 * Strategy:
 * 1. Identify Root.
 * 2. Split root's children into Left and Right lists to balance visual weight.
 * 3. Calculate space requirements for all subtrees.
 * 4. Layout Right side (Standard Tree).
 * 5. Layout Left side (Mirrored Tree).
 * 6. Handle orphans (disconnected nodes).
 */
export const calculateMindMapLayout = (nodes: NodeData[], edges: EdgeData[]): NodeData[] => {
  if (nodes.length === 0) return [];

  const { root, map } = buildTree(nodes, edges);
  if (!root) return nodes;

  // 1. Balance the Tree
  const leftChildren: TreeNode[] = [];
  const rightChildren: TreeNode[] = [];

  root.children.forEach((child, index) => {
    // Simple alternating strategy for balance
    if (index % 2 === 0) rightChildren.push(child);
    else leftChildren.push(child);
  });

  // 2. Measure
  root.children.forEach(c => calculateDimensions(c));

  const totalRightHeight = rightChildren.reduce((acc, c) => acc + c.subtreeHeight, 0);
  const totalLeftHeight = leftChildren.reduce((acc, c) => acc + c.subtreeHeight, 0);

  // 3. Position Root
  // We keep root where the user placed it (or 0,0 if fresh)
  root.x = root.data.position.x;
  root.y = root.data.position.y;
  const rootCy = root.y + (root.height / 2);

  // 4. Layout Right
  let currentY = rootCy - (totalRightHeight / 2);
  rightChildren.forEach(child => {
    const childCenter = currentY + (child.subtreeHeight / 2);
    layoutBranch(child, root.x + root.width + ROOT_MARGIN, childCenter, 1);
    currentY += child.subtreeHeight;
  });

  // 5. Layout Left
  currentY = rootCy - (totalLeftHeight / 2);
  leftChildren.forEach(child => {
    const childCenter = currentY + (child.subtreeHeight / 2);
    layoutBranchLeft(child, root.x - ROOT_MARGIN, childCenter);
    currentY += child.subtreeHeight;
  });

  // 6. Map to Result
  const result: NodeData[] = [];
  map.forEach(treeNode => {
    result.push({
      ...treeNode.data,
      position: { x: treeNode.x, y: treeNode.y }
    });
  });

  // 7. Handle Orphans (Stack below graph)
  const processedIds = new Set(result.map(n => n.id));
  let orphanY = root.y + Math.max(totalRightHeight, totalLeftHeight) + 200;
  
  nodes.forEach(n => {
    if (!processedIds.has(n.id)) {
      result.push({
        ...n,
        position: { x: root.x, y: orphanY }
      });
      orphanY += n.height + VERTICAL_GAP;
    }
  });

  return result;
};
