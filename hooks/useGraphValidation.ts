import { useMemo } from 'react';
import { NodeData, EdgeData } from '../types';

interface ValidationError {
  id: string;
  message: string;
}

/**
 * Custom hook to validate the integrity of the graph.
 * Currently checks for disconnected inputs on nodes that require them.
 * 
 * @param {NodeData[]} nodes - Current nodes.
 * @param {EdgeData[]} edges - Current edges.
 * @returns {Object} Validation state and errors.
 */
export const useGraphValidation = (nodes: NodeData[], edges: EdgeData[]) => {
  
  const validationErrors = useMemo(() => {
    const connectedTargets = new Set(edges.map(e => e.target));
    const errors: ValidationError[] = [];
    
    nodes.forEach(node => {
      // Logic: If a node expects inputs (inputs > 0) but has no incoming edges, it is invalid.
      // Triggers usually have inputs: 0, so they are valid roots.

      // Mind Map nodes are structural/brainstorming and do not require strict flow execution parents.
      if (node.type === 'mindmap_node') return;

      if (node.inputs > 0 && !connectedTargets.has(node.id)) {
        errors.push({ id: node.id, message: "Missing input connection" });
      }
    });
    
    return errors;
  }, [nodes, edges]);

  const invalidNodeIds = useMemo(() => new Set(validationErrors.map(e => e.id)), [validationErrors]);
  const isValid = validationErrors.length === 0;

  return {
    isValid,
    validationErrors,
    invalidNodeIds
  };
};