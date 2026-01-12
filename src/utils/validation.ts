import { FlowProject, EditorMode } from '../features/graph/types';

interface ValidationResult {
  isValid: boolean;
  mode: EditorMode;
  error: string | null;
}

export const validateFlowProject = (data: any): ValidationResult => {
  const result: ValidationResult = { isValid: false, mode: 'mindmap', error: null };

  if (!data || typeof data !== 'object') {
    result.error = "File content is not a valid JSON object.";
    return result;
  }

  const requiredKeys = ['nodes', 'edges', 'viewport', 'version'];
  for (const key of requiredKeys) {
    if (!(key in data)) {
      result.error = `Missing required property: '${key}'`;
      return result;
    }
  }

  // Force mindmap
  result.mode = 'mindmap';

  if (!Array.isArray(data.nodes)) {
    result.error = "'nodes' must be an array.";
    return result;
  }
  
  if (!Array.isArray(data.edges)) {
    result.error = "'edges' must be an array.";
    return result;
  }

  const vp = data.viewport;
  if (typeof vp.x !== 'number' || typeof vp.y !== 'number' || typeof vp.zoom !== 'number') {
    result.error = "'viewport' must contain x, y, and zoom as numbers.";
    return result;
  }

  result.isValid = true;
  return result;
};