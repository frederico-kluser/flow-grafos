import { NodeData, EdgeData } from '../../types';
import { fruchtermanReingold, forceAtlas2, centerLayout, ForceDirectedConfig } from './ForceDirected';
import { analyzeGraph, recommendLayout, LayoutAlgorithm, GraphMetrics, topologicalSort, findRootNodes } from './GraphAnalysis';

// --- Hierarchical Layout (Improved Mindmap) ---

const HORIZONTAL_GAP = 280;
const VERTICAL_GAP = 40;
const ROOT_MARGIN = 120;

interface TreeNode {
  id: string;
  data: NodeData;
  children: TreeNode[];
  subtreeHeight: number;
  subtreeWidth: number;
  x: number;
  y: number;
}

/**
 * Builds a tree structure from flat node/edge arrays.
 */
const buildTree = (
  nodes: NodeData[],
  edges: EdgeData[]
): { root: TreeNode | null; orphans: NodeData[] } => {
  const nodeMap = new Map<string, TreeNode>();

  // Initialize all nodes
  nodes.forEach(n => {
    nodeMap.set(n.id, {
      id: n.id,
      data: n,
      children: [],
      subtreeHeight: n.height,
      subtreeWidth: n.width,
      x: 0,
      y: 0
    });
  });

  // Build parent-child relationships
  const hasParent = new Set<string>();
  edges.forEach(e => {
    const parent = nodeMap.get(e.source);
    const child = nodeMap.get(e.target);
    if (parent && child) {
      parent.children.push(child);
      hasParent.add(e.target);
    }
  });

  // Find root(s) - nodes with no incoming edges
  const roots = nodes.filter(n => !hasParent.has(n.id));

  // Identify orphans (nodes not connected to anything)
  const connectedIds = new Set<string>();
  edges.forEach(e => {
    connectedIds.add(e.source);
    connectedIds.add(e.target);
  });
  const orphans = nodes.filter(n => !connectedIds.has(n.id));

  // Find the best root
  let root: TreeNode | null = null;

  if (roots.length > 0) {
    // Prefer node with "central" or "root" in label
    const preferredRoot = roots.find(n =>
      n.label.toLowerCase().includes('central') ||
      n.label.toLowerCase().includes('root') ||
      n.label.toLowerCase().includes('main')
    );
    root = nodeMap.get(preferredRoot?.id || roots[0].id) || null;
  }

  return { root, orphans };
};

/**
 * Calculates subtree dimensions (bottom-up).
 */
const calculateDimensions = (node: TreeNode): void => {
  if (node.children.length === 0) {
    node.subtreeHeight = node.data.height + VERTICAL_GAP;
    node.subtreeWidth = node.data.width;
    return;
  }

  let childrenTotalHeight = 0;
  let maxChildWidth = 0;

  node.children.forEach(child => {
    calculateDimensions(child);
    childrenTotalHeight += child.subtreeHeight;
    maxChildWidth = Math.max(maxChildWidth, child.subtreeWidth);
  });

  node.subtreeHeight = Math.max(node.data.height + VERTICAL_GAP, childrenTotalHeight);
  node.subtreeWidth = node.data.width + HORIZONTAL_GAP + maxChildWidth;
};

/**
 * Positions nodes in a branch (right-side layout).
 */
const layoutBranchRight = (node: TreeNode, x: number, yCenter: number): void => {
  node.x = x;
  node.y = yCenter - (node.data.height / 2);

  if (node.children.length === 0) return;

  const totalChildHeight = node.children.reduce((acc, c) => acc + c.subtreeHeight, 0);
  let currentY = yCenter - (totalChildHeight / 2);

  node.children.forEach(child => {
    const childCenter = currentY + (child.subtreeHeight / 2);
    layoutBranchRight(child, x + node.data.width + HORIZONTAL_GAP, childCenter);
    currentY += child.subtreeHeight;
  });
};

/**
 * Positions nodes in a branch (left-side layout).
 */
const layoutBranchLeft = (node: TreeNode, rightAnchor: number, yCenter: number): void => {
  node.x = rightAnchor - node.data.width;
  node.y = yCenter - (node.data.height / 2);

  if (node.children.length === 0) return;

  const totalChildHeight = node.children.reduce((acc, c) => acc + c.subtreeHeight, 0);
  let currentY = yCenter - (totalChildHeight / 2);

  node.children.forEach(child => {
    const childCenter = currentY + (child.subtreeHeight / 2);
    layoutBranchLeft(child, node.x - HORIZONTAL_GAP, childCenter);
    currentY += child.subtreeHeight;
  });
};

/**
 * Hierarchical (mindmap) layout algorithm.
 * Balances children between left and right sides.
 */
export const hierarchicalLayout = (
  nodes: NodeData[],
  edges: EdgeData[],
  direction: 'TB' | 'LR' | 'balanced' = 'balanced'
): NodeData[] => {
  if (nodes.length === 0) return [];
  if (nodes.length === 1) return nodes;

  const { root, orphans } = buildTree(nodes, edges);

  if (!root) {
    // No clear root - fallback to force-directed
    return fruchtermanReingold(nodes, edges);
  }

  // Balance children into left/right groups
  const leftChildren: TreeNode[] = [];
  const rightChildren: TreeNode[] = [];

  if (direction === 'balanced') {
    // Alternate children for balance
    root.children.forEach((child, i) => {
      if (i % 2 === 0) {
        rightChildren.push(child);
      } else {
        leftChildren.push(child);
      }
    });
  } else if (direction === 'LR') {
    rightChildren.push(...root.children);
  } else {
    // TB - all go right but we'll rotate later
    rightChildren.push(...root.children);
  }

  // Calculate dimensions for each branch
  [...leftChildren, ...rightChildren].forEach(child => calculateDimensions(child));

  const totalRightHeight = rightChildren.reduce((acc, c) => acc + c.subtreeHeight, 0);
  const totalLeftHeight = leftChildren.reduce((acc, c) => acc + c.subtreeHeight, 0);

  // Position root at center
  root.x = root.data.position.x;
  root.y = root.data.position.y;
  const rootCenterY = root.y + root.data.height / 2;

  // Layout right branch
  let currentY = rootCenterY - (totalRightHeight / 2);
  rightChildren.forEach(child => {
    const childCenter = currentY + child.subtreeHeight / 2;
    layoutBranchRight(child, root.x + root.data.width + ROOT_MARGIN, childCenter);
    currentY += child.subtreeHeight;
  });

  // Layout left branch
  currentY = rootCenterY - (totalLeftHeight / 2);
  leftChildren.forEach(child => {
    const childCenter = currentY + child.subtreeHeight / 2;
    layoutBranchLeft(child, root.x - ROOT_MARGIN, childCenter);
    currentY += child.subtreeHeight;
  });

  // Collect all positioned nodes
  const result: NodeData[] = [];
  const processedIds = new Set<string>();

  const collectNodes = (node: TreeNode) => {
    processedIds.add(node.id);
    result.push({
      ...node.data,
      position: { x: Math.round(node.x), y: Math.round(node.y) }
    });
    node.children.forEach(collectNodes);
  };

  collectNodes(root);

  // Handle orphans - stack them below the graph
  const maxY = Math.max(...result.map(n => n.position.y + n.height), 0);
  let orphanY = maxY + 100;

  nodes.forEach(n => {
    if (!processedIds.has(n.id)) {
      result.push({
        ...n,
        position: { x: Math.round(root.x), y: Math.round(orphanY) }
      });
      orphanY += n.height + VERTICAL_GAP;
    }
  });

  return result;
};

/**
 * Grid layout for disconnected or simple graphs.
 */
export const gridLayout = (
  nodes: NodeData[],
  startX: number = 0,
  startY: number = 0,
  columns: number = 4,
  gapX: number = 50,
  gapY: number = 50
): NodeData[] => {
  if (nodes.length === 0) return [];

  const nodeWidth = nodes[0]?.width || 256;
  const nodeHeight = nodes[0]?.height || 100;

  return nodes.map((node, i) => {
    const col = i % columns;
    const row = Math.floor(i / columns);

    return {
      ...node,
      position: {
        x: startX + col * (nodeWidth + gapX),
        y: startY + row * (nodeHeight + gapY)
      }
    };
  });
};

/**
 * Main layout engine interface.
 */
export interface LayoutOptions {
  algorithm?: LayoutAlgorithm | 'auto';
  forceConfig?: Partial<ForceDirectedConfig>;
  hierarchicalDirection?: 'TB' | 'LR' | 'balanced';
  centerResult?: boolean;
  preserveRootPosition?: boolean;
}

/**
 * Unified layout function that selects the best algorithm automatically.
 */
export const calculateLayout = (
  nodes: NodeData[],
  edges: EdgeData[],
  options: LayoutOptions = {}
): NodeData[] => {
  if (nodes.length === 0) return [];

  const {
    algorithm = 'auto',
    forceConfig = {},
    hierarchicalDirection = 'balanced',
    centerResult = false,
    preserveRootPosition = true
  } = options;

  let selectedAlgorithm: LayoutAlgorithm = 'hierarchical';

  // Auto-detect best algorithm
  if (algorithm === 'auto') {
    const recommendation = recommendLayout(nodes, edges);
    selectedAlgorithm = recommendation.algorithm;
  } else {
    selectedAlgorithm = algorithm;
  }

  let result: NodeData[];

  // Store original root position for reference
  const rootNodes = findRootNodes(nodes, edges);
  const originalRootPos = rootNodes[0]?.position || nodes[0]?.position || { x: 0, y: 0 };

  switch (selectedAlgorithm) {
    case 'force-directed':
      // Choose between FR and FA2 based on graph size
      const metrics = analyzeGraph(nodes, edges);
      if (metrics.nodeCount > 50 || metrics.density > 0.2) {
        result = forceAtlas2(nodes, edges, forceConfig);
      } else {
        result = fruchtermanReingold(nodes, edges, forceConfig);
      }
      break;

    case 'grid':
      result = gridLayout(nodes);
      break;

    case 'radial':
      // Radial is similar to hierarchical for now
      result = hierarchicalLayout(nodes, edges, 'balanced');
      break;

    case 'hierarchical':
    default:
      result = hierarchicalLayout(nodes, edges, hierarchicalDirection);
      break;
  }

  // Center the result if requested
  if (centerResult) {
    const viewportCenterX = window.innerWidth / 2;
    const viewportCenterY = window.innerHeight / 2;
    result = centerLayout(result, viewportCenterX, viewportCenterY);
  }

  // Preserve original root position
  if (preserveRootPosition && rootNodes.length > 0) {
    const newRootPos = result.find(n => n.id === rootNodes[0].id)?.position;
    if (newRootPos) {
      const offsetX = originalRootPos.x - newRootPos.x;
      const offsetY = originalRootPos.y - newRootPos.y;

      result = result.map(n => ({
        ...n,
        position: {
          x: Math.round(n.position.x + offsetX),
          y: Math.round(n.position.y + offsetY)
        }
      }));
    }
  }

  return result;
};

/**
 * Export analysis function for external use.
 */
export { analyzeGraph, recommendLayout };
export type { GraphMetrics, LayoutAlgorithm };
