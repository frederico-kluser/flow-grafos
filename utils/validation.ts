import { FlowProject, NodeData, EdgeData, ViewportTransform } from '../types';

/**
 * Validates if an unknown object matches the FlowProject structure.
 * Returns a tuple: [isValid, errorMessage].
 */
export const validateFlowProject = (data: any): [boolean, string | null] => {
  if (!data || typeof data !== 'object') {
    return [false, "File content is not a valid JSON object."];
  }

  // 1. Check Root Properties
  const requiredKeys = ['nodes', 'edges', 'viewport', 'version'];
  for (const key of requiredKeys) {
    if (!(key in data)) {
      return [false, `Missing required property: '${key}'`];
    }
  }

  // 2. Validate Nodes Array
  if (!Array.isArray(data.nodes)) {
    return [false, "'nodes' must be an array."];
  }
  
  for (let i = 0; i < data.nodes.length; i++) {
    const node = data.nodes[i];
    if (!node.id || typeof node.id !== 'string') return [false, `Node at index ${i} is missing a valid 'id'.`];
    if (!node.type || typeof node.type !== 'string') return [false, `Node '${node.id}' is missing a valid 'type'.`];
    if (!node.position || typeof node.position.x !== 'number' || typeof node.position.y !== 'number') {
      return [false, `Node '${node.id}' has invalid position data.`];
    }
  }

  // 3. Validate Edges Array
  if (!Array.isArray(data.edges)) {
    return [false, "'edges' must be an array."];
  }

  for (let i = 0; i < data.edges.length; i++) {
    const edge = data.edges[i];
    if (!edge.id || typeof edge.id !== 'string') return [false, `Edge at index ${i} is missing a valid 'id'.`];
    if (!edge.source || typeof edge.source !== 'string') return [false, `Edge '${edge.id}' is missing a valid 'source'.`];
    if (!edge.target || typeof edge.target !== 'string') return [false, `Edge '${edge.id}' is missing a valid 'target'.`];
  }

  // 4. Validate Viewport
  const vp = data.viewport;
  if (typeof vp.x !== 'number' || typeof vp.y !== 'number' || typeof vp.zoom !== 'number') {
    return [false, "'viewport' must contain x, y, and zoom as numbers."];
  }

  return [true, null];
};