import { FlowProject, EditorMode } from '../types';

interface ValidationResult {
  isValid: boolean;
  mode: EditorMode;
  error: string | null;
}

/**
 * Validates if an unknown object matches the FlowProject structure.
 * Returns an object containing validity, detected mode, and error message.
 */
export const validateFlowProject = (data: any): ValidationResult => {
  const result: ValidationResult = { isValid: false, mode: 'flow', error: null };

  if (!data || typeof data !== 'object') {
    result.error = "File content is not a valid JSON object.";
    return result;
  }

  // 1. Check Root Properties
  const requiredKeys = ['nodes', 'edges', 'viewport', 'version'];
  for (const key of requiredKeys) {
    if (!(key in data)) {
      result.error = `Missing required property: '${key}'`;
      return result;
    }
  }

  // 2. Identify Mode (Default to 'flow' if missing for backward compatibility)
  if (data.mode === 'mindmap') {
    result.mode = 'mindmap';
  } else {
    result.mode = 'flow';
  }

  // 3. Validate Nodes Array
  if (!Array.isArray(data.nodes)) {
    result.error = "'nodes' must be an array.";
    return result;
  }
  
  for (let i = 0; i < data.nodes.length; i++) {
    const node = data.nodes[i];
    if (!node.id || typeof node.id !== 'string') {
        result.error = `Node at index ${i} is missing a valid 'id'.`;
        return result;
    }
    if (!node.type || typeof node.type !== 'string') {
        result.error = `Node '${node.id}' is missing a valid 'type'.`;
        return result;
    }
    if (!node.position || typeof node.position.x !== 'number' || typeof node.position.y !== 'number') {
      result.error = `Node '${node.id}' has invalid position data.`;
      return result;
    }
  }

  // 4. Validate Edges Array
  if (!Array.isArray(data.edges)) {
    result.error = "'edges' must be an array.";
    return result;
  }

  for (let i = 0; i < data.edges.length; i++) {
    const edge = data.edges[i];
    if (!edge.id || typeof edge.id !== 'string') {
        result.error = `Edge at index ${i} is missing a valid 'id'.`;
        return result;
    }
    if (!edge.source || typeof edge.source !== 'string') {
        result.error = `Edge '${edge.id}' is missing a valid 'source'.`;
        return result;
    }
    if (!edge.target || typeof edge.target !== 'string') {
        result.error = `Edge '${edge.id}' is missing a valid 'target'.`;
        return result;
    }
  }

  // 5. Validate Viewport
  const vp = data.viewport;
  if (typeof vp.x !== 'number' || typeof vp.y !== 'number' || typeof vp.zoom !== 'number') {
    result.error = "'viewport' must contain x, y, and zoom as numbers.";
    return result;
  }

  result.isValid = true;
  return result;
};