import { NodeData, EdgeData } from '../types';

interface VisibilityResult {
  visibleNodes: NodeData[];
  visibleNodeIds: Set<string>;
  visibleEdges: EdgeData[];
}

/**
 * Traverses the graph starting from root nodes (or all nodes if disconnected)
 * to determine which nodes are visible based on the 'collapsed' state of edges.
 * 
 * Logic:
 * 1. An edge is "visible" if its source node is visible.
 * 2. If an edge is 'collapsed', its target node is NOT added to the visible queue (branch hidden).
 * 3. If an edge is NOT 'collapsed', its target node is added to the visible queue.
 */
export const getGraphVisibility = (nodes: NodeData[], edges: EdgeData[]): VisibilityResult => {
  const visibleNodeIds = new Set<string>();
  const visibleEdges: EdgeData[] = [];
  
  // 1. Identify potential roots. In a strict tree, it's nodes with in-degree 0.
  // In a mixed graph, we might want to start with the 'Central Topic' or any node with no incoming edges.
  // Fallback: If map is circular or complex, we start with all nodes that are not targets of any edge.
  const targetIds = new Set(edges.map(e => e.target));
  const roots = nodes.filter(n => !targetIds.has(n.id));
  
  // If no clear roots (circular dependency or empty), fall back to the first node or all
  const queue = roots.length > 0 ? [...roots] : (nodes.length > 0 ? [nodes[0]] : []);

  // Mark roots as visible
  queue.forEach(n => visibleNodeIds.add(n.id));

  // 2. Traversal
  // We use a separate queue for processing to handle cycles gracefully if they exist
  const processingQueue = [...queue];
  const visited = new Set<string>(queue.map(n => n.id));

  while (processingQueue.length > 0) {
    const current = processingQueue.shift()!;
    
    // Find outgoing edges from this visible node
    const outgoing = edges.filter(e => e.source === current.id);

    outgoing.forEach(edge => {
      // The edge itself is visible if the source is visible
      visibleEdges.push(edge);

      // If the edge is collapsed, we do NOT traverse to the target
      // This effectively hides the target node and its subtree
      if (edge.collapsed) {
        return; 
      }

      // If open, add target to visible set
      if (!visited.has(edge.target)) {
        visited.add(edge.target);
        visibleNodeIds.add(edge.target);
        
        const targetNode = nodes.find(n => n.id === edge.target);
        if (targetNode) {
          processingQueue.push(targetNode);
        }
      }
    });
  }

  // Filter the actual NodeData objects
  const visibleNodes = nodes.filter(n => visibleNodeIds.has(n.id));

  return { visibleNodes, visibleNodeIds, visibleEdges };
};