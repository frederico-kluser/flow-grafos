import { NodeData, EdgeData } from '../types';

// --- Configuration ---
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
  subtreeHeight: number; // Total height of this node + all descendants
  x: number;
  y: number;
  side?: 'left' | 'right'; // Which side of the root this branch belongs to
}

/**
 * Helper to find a smart position for a new node near its parent.
 * Used when manually adding nodes via context menu.
 */
export const findSmartPosition = (
  allNodes: NodeData[],
  parent: NodeData,
  side: 'left'|'right'|'top'|'bottom'
): { x: number, y: number } => {
  // Simple heuristic for manual addition
  const dirX = side === 'left' ? -1 : (side === 'right' ? 1 : 0);
  const dirY = side === 'top' ? -1 : (side === 'bottom' ? 1 : 0);
  
  return {
      x: parent.position.x + (dirX * 300) + (dirY === 0 ? 50 : 0),
      y: parent.position.y + (dirY * 200) + (dirX === 0 ? 50 : 0)
  };
};

/**
 * 1. Build Tree Structure from flat arrays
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

  // Connect children
  // Note: We assume edges go Source -> Target (Parent -> Child)
  edges.forEach(e => {
    const parent = map.get(e.source);
    const child = map.get(e.target);
    if (parent && child) {
      parent.children.push(child);
    }
  });

  // Find Root (The node with 'root' ID or the one with no incoming edges)
  let root = map.get('root');
  
  if (!root) {
      const childrenIds = new Set(edges.map(e => e.target));
      const potentialRoots = nodes.filter(n => !childrenIds.has(n.id));
      // Prioritize "Central Topic" label if ID is not 'root'
      const candidate = potentialRoots.find(n => n.label.toLowerCase().includes('central')) || potentialRoots[0];
      
      if (candidate) {
          root = map.get(candidate.id);
      }
  }
  
  // Handle circular dependencies or disconnected graphs roughly
  // (We just layout the main tree found from the identified root)
  return { root, map };
};

/**
 * 2. Calculate Subtree Dimensions (Bottom-Up)
 * Determines how much vertical space each branch needs.
 */
const calculateDimensions = (node: TreeNode) => {
  if (node.children.length === 0) {
    node.subtreeHeight = node.height + VERTICAL_GAP;
    return;
  }

  // Recurse
  let childrenTotalHeight = 0;
  node.children.forEach(child => {
    calculateDimensions(child);
    childrenTotalHeight += child.subtreeHeight;
  });

  // The node's height is the max of (Its own height, Sum of children heights)
  // We center the parent relative to children, so we need enough space for whichever is bigger.
  // Actually, for strict non-overlap, the subtree height is the sum of children heights
  // (if children exist), because the parent sits "next" to them, not "containing" them vertically 
  // in a standard mind map (Left-Right).
  node.subtreeHeight = Math.max(node.height + VERTICAL_GAP, childrenTotalHeight);
};

/**
 * 3. Position Nodes (Top-Down)
 */
const layoutBranch = (node: TreeNode, x: number, yCenter: number, direction: -1 | 1) => {
  // Set current node position
  // yCenter is the vertical center of the available space for this subtree
  node.x = x;
  node.y = yCenter - (node.height / 2);

  if (node.children.length === 0) return;

  // Calculate starting Y for children block
  // The children block has total height `node.subtreeHeight` (roughly), or strictly sum of children.subtreeHeight
  const totalChildrenHeight = node.children.reduce((acc, c) => acc + c.subtreeHeight, 0);
  
  let currentChildY = yCenter - (totalChildrenHeight / 2);

  node.children.forEach(child => {
    const childCenter = currentChildY + (child.subtreeHeight / 2);
    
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
 * Main Layout Function
 */
export const calculateMindMapLayout = (nodes: NodeData[], edges: EdgeData[]): NodeData[] => {
  if (nodes.length === 0) return [];

  const { root, map } = buildTree(nodes, edges);
  if (!root) return nodes; // Should not happen in normal usage

  // 1. Separate Root Children into Left and Right lists to balance the tree
  // We can alternate them, or split by half. Alternating usually looks better balanced.
  const leftChildren: TreeNode[] = [];
  const rightChildren: TreeNode[] = [];

  root.children.forEach((child, index) => {
    if (index % 2 === 0) rightChildren.push(child);
    else leftChildren.push(child);
  });

  // 2. Assign these temporary lists back to "virtual" root children for calculation
  // We calculate dimensions for the left set and right set independently
  
  // Calculate dimensions for all sub-nodes first
  root.children.forEach(c => calculateDimensions(c));

  const totalRightHeight = rightChildren.reduce((acc, c) => acc + c.subtreeHeight, 0);
  const totalLeftHeight = leftChildren.reduce((acc, c) => acc + c.subtreeHeight, 0);

  // 3. Position Root at Center (0,0 or preserve current if wanted, let's reset to 0,0 for clean layout)
  // Or keep root where it is? Usually Auto-Layout recenters relative to root.
  root.x = root.data.position.x;
  root.y = root.data.position.y;
  const rootCx = root.x + (root.width / 2);
  const rootCy = root.y + (root.height / 2);

  // 4. Layout Right Side
  let currentY = rootCy - (totalRightHeight / 2);
  rightChildren.forEach(child => {
    const childCenter = currentY + (child.subtreeHeight / 2);
    layoutBranch(child, root.x + root.width + ROOT_MARGIN, childCenter, 1);
    currentY += child.subtreeHeight;
  });

  // 5. Layout Left Side
  currentY = rootCy - (totalLeftHeight / 2);
  leftChildren.forEach(child => {
    const childCenter = currentY + (child.subtreeHeight / 2);
    // For left side, x is: RootX - Margin - ChildWidth
    // But layoutBranch sets 'x' as the left edge.
    // If we want the node to END at RootX - Margin, its X is RootX - Margin - NodeWidth.
    // However, our recursive layoutBranch logic assumes X is the "start" in direction.
    // Let's modify logic slightly: The `x` passed to layoutBranch is the Anchor X.
    
    // We need to pass the calculated X.
    // Since width is variable, we pass the "Anchor" column X.
    // layoutBranch(child, root.x - ROOT_MARGIN - child.width, childCenter, -1);
    
    // To keep recursion simple with variable widths, let's do a specialized left layout or just fix X after.
    // Better: Standard layoutBranch assumes growing RIGHT. 
    // We can write a specific layoutBranchLeft or simply allow direction logic to subtract width inside.
    
    layoutBranchLeft(child, root.x - ROOT_MARGIN, childCenter);
    currentY += child.subtreeHeight;
  });

  // Helper for Left side specific coordinates
  function layoutBranchLeft(node: TreeNode, rightAnchorX: number, yCenter: number) {
     node.x = rightAnchorX - node.width;
     node.y = yCenter - (node.height / 2);
     
     if (node.children.length === 0) return;

     const totalH = node.children.reduce((acc, c) => acc + c.subtreeHeight, 0);
     let curY = yCenter - (totalH / 2);
     
     node.children.forEach(child => {
         const cCenter = curY + (child.subtreeHeight / 2);
         layoutBranchLeft(child, node.x - HORIZONTAL_GAP + (node.width - child.width), cCenter); // Align somewhat or just shift
         // Better: Left anchor of parent minus gap is Right anchor of child
         layoutBranchLeft(child, node.x - HORIZONTAL_GAP, cCenter);
         curY += child.subtreeHeight;
     });
  }

  // 6. Map back to flat NodeData
  const result: NodeData[] = [];
  map.forEach(treeNode => {
    result.push({
      ...treeNode.data,
      position: { x: treeNode.x, y: treeNode.y }
    });
  });

  // Add back any disconnected nodes (orphans) that weren't in the tree
  // We place them in a stack below the graph so they aren't lost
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