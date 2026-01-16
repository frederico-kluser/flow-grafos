import { NodeData, EdgeData } from '../../types';

/**
 * Graph metrics used for automatic algorithm selection.
 */
export interface GraphMetrics {
  nodeCount: number;
  edgeCount: number;
  density: number;           // edges / max possible edges
  avgDegree: number;         // average connections per node
  maxDegree: number;         // highest degree node
  isTree: boolean;           // exactly n-1 edges and connected
  isDAG: boolean;            // no cycles (directed acyclic graph)
  isConnected: boolean;      // all nodes reachable
  componentCount: number;    // number of connected components
  cyclomaticComplexity: number;  // edges - nodes + components
  hasIsolatedNodes: boolean; // nodes with no connections
}

export type LayoutAlgorithm = 'hierarchical' | 'force-directed' | 'radial' | 'grid';

export interface LayoutRecommendation {
  algorithm: LayoutAlgorithm;
  confidence: number;  // 0-1
  reason: string;
  config?: Record<string, any>;
}

/**
 * Builds an adjacency list from edges.
 */
const buildAdjacencyList = (
  nodes: NodeData[],
  edges: EdgeData[]
): Map<string, Set<string>> => {
  const adj = new Map<string, Set<string>>();

  // Initialize all nodes
  nodes.forEach(n => adj.set(n.id, new Set()));

  // Add edges (undirected for connectivity analysis)
  edges.forEach(e => {
    adj.get(e.source)?.add(e.target);
    adj.get(e.target)?.add(e.source);
  });

  return adj;
};

/**
 * Builds a directed adjacency list (only source -> target).
 */
const buildDirectedAdjacencyList = (
  nodes: NodeData[],
  edges: EdgeData[]
): Map<string, Set<string>> => {
  const adj = new Map<string, Set<string>>();
  nodes.forEach(n => adj.set(n.id, new Set()));
  edges.forEach(e => adj.get(e.source)?.add(e.target));
  return adj;
};

/**
 * Counts connected components using BFS.
 */
const countConnectedComponents = (
  nodes: NodeData[],
  adj: Map<string, Set<string>>
): number => {
  if (nodes.length === 0) return 0;

  const visited = new Set<string>();
  let components = 0;

  for (const node of nodes) {
    if (!visited.has(node.id)) {
      components++;

      // BFS from this node
      const queue = [node.id];
      visited.add(node.id);

      while (queue.length > 0) {
        const current = queue.shift()!;
        const neighbors = adj.get(current) || new Set();

        for (const neighbor of neighbors) {
          if (!visited.has(neighbor)) {
            visited.add(neighbor);
            queue.push(neighbor);
          }
        }
      }
    }
  }

  return components;
};

/**
 * Detects cycles in a directed graph using DFS.
 */
const hasCycles = (
  nodes: NodeData[],
  directedAdj: Map<string, Set<string>>
): boolean => {
  const WHITE = 0;  // Not visited
  const GRAY = 1;   // Currently in recursion stack
  const BLACK = 2;  // Fully processed

  const color = new Map<string, number>();
  nodes.forEach(n => color.set(n.id, WHITE));

  const dfs = (nodeId: string): boolean => {
    color.set(nodeId, GRAY);

    const neighbors = directedAdj.get(nodeId) || new Set();
    for (const neighbor of neighbors) {
      const neighborColor = color.get(neighbor);

      if (neighborColor === GRAY) {
        // Back edge found - cycle!
        return true;
      }

      if (neighborColor === WHITE && dfs(neighbor)) {
        return true;
      }
    }

    color.set(nodeId, BLACK);
    return false;
  };

  for (const node of nodes) {
    if (color.get(node.id) === WHITE) {
      if (dfs(node.id)) {
        return true;
      }
    }
  }

  return false;
};

/**
 * Finds the root nodes (nodes with no incoming edges).
 */
export const findRootNodes = (
  nodes: NodeData[],
  edges: EdgeData[]
): NodeData[] => {
  const hasIncoming = new Set(edges.map(e => e.target));
  return nodes.filter(n => !hasIncoming.has(n.id));
};

/**
 * Performs topological sort on a DAG.
 * Returns null if graph has cycles.
 */
export const topologicalSort = (
  nodes: NodeData[],
  edges: EdgeData[]
): NodeData[] | null => {
  const directedAdj = buildDirectedAdjacencyList(nodes, edges);

  // Count in-degrees
  const inDegree = new Map<string, number>();
  nodes.forEach(n => inDegree.set(n.id, 0));
  edges.forEach(e => {
    inDegree.set(e.target, (inDegree.get(e.target) || 0) + 1);
  });

  // Start with nodes that have no incoming edges
  const queue: string[] = [];
  nodes.forEach(n => {
    if (inDegree.get(n.id) === 0) {
      queue.push(n.id);
    }
  });

  const result: string[] = [];
  const nodeMap = new Map(nodes.map(n => [n.id, n]));

  while (queue.length > 0) {
    const current = queue.shift()!;
    result.push(current);

    const neighbors = directedAdj.get(current) || new Set();
    for (const neighbor of neighbors) {
      const newDegree = (inDegree.get(neighbor) || 0) - 1;
      inDegree.set(neighbor, newDegree);

      if (newDegree === 0) {
        queue.push(neighbor);
      }
    }
  }

  // If we couldn't process all nodes, there's a cycle
  if (result.length !== nodes.length) {
    return null;
  }

  return result.map(id => nodeMap.get(id)!);
};

/**
 * Analyzes the graph structure and returns metrics.
 */
export const analyzeGraph = (
  nodes: NodeData[],
  edges: EdgeData[]
): GraphMetrics => {
  if (nodes.length === 0) {
    return {
      nodeCount: 0,
      edgeCount: 0,
      density: 0,
      avgDegree: 0,
      maxDegree: 0,
      isTree: false,
      isDAG: true,
      isConnected: true,
      componentCount: 0,
      cyclomaticComplexity: 0,
      hasIsolatedNodes: false
    };
  }

  const n = nodes.length;
  const m = edges.length;

  // Build adjacency lists
  const undirectedAdj = buildAdjacencyList(nodes, edges);
  const directedAdj = buildDirectedAdjacencyList(nodes, edges);

  // Calculate degrees
  const degrees = nodes.map(node => (undirectedAdj.get(node.id)?.size || 0));
  const maxDegree = Math.max(...degrees);
  const avgDegree = degrees.reduce((a, b) => a + b, 0) / n;

  // Connected components
  const componentCount = countConnectedComponents(nodes, undirectedAdj);
  const isConnected = componentCount === 1;

  // Check for cycles
  const graphHasCycles = hasCycles(nodes, directedAdj);
  const isDAG = !graphHasCycles;

  // Tree check: connected + exactly n-1 edges + no cycles
  const isTree = isConnected && m === n - 1 && isDAG;

  // Density: actual edges / max possible edges
  const maxPossibleEdges = (n * (n - 1)) / 2;
  const density = maxPossibleEdges > 0 ? m / maxPossibleEdges : 0;

  // Cyclomatic complexity: m - n + 2 * components (for connected: m - n + 2)
  const cyclomaticComplexity = m - n + componentCount;

  // Check for isolated nodes
  const hasIsolatedNodes = degrees.some(d => d === 0);

  return {
    nodeCount: n,
    edgeCount: m,
    density,
    avgDegree,
    maxDegree,
    isTree,
    isDAG,
    isConnected,
    componentCount,
    cyclomaticComplexity,
    hasIsolatedNodes
  };
};

/**
 * Recommends the best layout algorithm based on graph metrics.
 */
export const recommendLayout = (
  nodes: NodeData[],
  edges: EdgeData[]
): LayoutRecommendation => {
  const metrics = analyzeGraph(nodes, edges);

  // Very small graphs: anything works
  if (metrics.nodeCount <= 3) {
    return {
      algorithm: 'hierarchical',
      confidence: 0.9,
      reason: 'Small graph - hierarchical provides clean layout',
      config: { direction: 'TB' }
    };
  }

  // Tree structure: hierarchical or radial
  if (metrics.isTree) {
    // Deep trees work better with hierarchical
    // Wide trees work better with radial
    const roots = findRootNodes(nodes, edges);
    if (roots.length === 1) {
      return {
        algorithm: 'hierarchical',
        confidence: 0.95,
        reason: 'Tree structure detected with single root',
        config: { direction: 'TB' }
      };
    }
    return {
      algorithm: 'hierarchical',
      confidence: 0.85,
      reason: 'Forest structure (multiple trees)',
      config: { direction: 'TB' }
    };
  }

  // DAG (Directed Acyclic Graph): hierarchical
  if (metrics.isDAG) {
    return {
      algorithm: 'hierarchical',
      confidence: 0.9,
      reason: 'DAG structure - hierarchical shows flow',
      config: { direction: 'LR' }
    };
  }

  // Large graphs: force-directed with Barnes-Hut
  if (metrics.nodeCount > 100) {
    return {
      algorithm: 'force-directed',
      confidence: 0.8,
      reason: 'Large graph - force-directed with Barnes-Hut',
      config: {
        useBarnesHut: true,
        iterations: 500
      }
    };
  }

  // Dense graphs: force-directed
  if (metrics.density > 0.3) {
    return {
      algorithm: 'force-directed',
      confidence: 0.85,
      reason: 'Dense graph - force-directed reveals clusters',
      config: { iterations: 300 }
    };
  }

  // Graphs with cycles: force-directed
  if (metrics.cyclomaticComplexity > 0) {
    return {
      algorithm: 'force-directed',
      confidence: 0.8,
      reason: 'Cyclic graph - force-directed handles cycles well',
      config: { iterations: 300 }
    };
  }

  // Multiple disconnected components
  if (metrics.componentCount > 1) {
    return {
      algorithm: 'force-directed',
      confidence: 0.75,
      reason: 'Multiple components - force-directed with gravity',
      config: {
        gravity: 0.2,
        iterations: 300
      }
    };
  }

  // Default: hierarchical for mindmap-style
  return {
    algorithm: 'hierarchical',
    confidence: 0.7,
    reason: 'Default recommendation for mindmap structure',
    config: { direction: 'TB' }
  };
};

/**
 * Gets statistics about the graph for display/debugging.
 */
export const getGraphStats = (
  nodes: NodeData[],
  edges: EdgeData[]
): string => {
  const metrics = analyzeGraph(nodes, edges);
  const recommendation = recommendLayout(nodes, edges);

  return `
Graph Statistics:
- Nodes: ${metrics.nodeCount}
- Edges: ${metrics.edgeCount}
- Density: ${(metrics.density * 100).toFixed(1)}%
- Avg Degree: ${metrics.avgDegree.toFixed(1)}
- Max Degree: ${metrics.maxDegree}
- Connected: ${metrics.isConnected ? 'Yes' : 'No'}
- Components: ${metrics.componentCount}
- Is Tree: ${metrics.isTree ? 'Yes' : 'No'}
- Is DAG: ${metrics.isDAG ? 'Yes' : 'No'}
- Cyclomatic Complexity: ${metrics.cyclomaticComplexity}

Recommended Layout: ${recommendation.algorithm}
Confidence: ${(recommendation.confidence * 100).toFixed(0)}%
Reason: ${recommendation.reason}
`.trim();
};
