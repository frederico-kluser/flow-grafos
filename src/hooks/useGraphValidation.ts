import { useMemo } from 'react';
import { NodeData, EdgeData } from '../features/graph/types';

interface ValidationError {
  id: string;
  message: string;
}

export const useGraphValidation = (nodes: NodeData[], edges: EdgeData[]) => {
  const validationErrors = useMemo(() => {
    const connectedTargets = new Set(edges.map(e => e.target));
    const errors: ValidationError[] = [];
    
    nodes.forEach(node => {
      if (node.type === 'mindmap_node') return;
      if (node.inputs > 0 && !connectedTargets.has(node.id)) {
        errors.push({ id: node.id, message: "Missing input connection" });
      }
    });
    
    return errors;
  }, [nodes, edges]);

  const invalidNodeIds = useMemo(() => new Set(validationErrors.map(e => e.id)), [validationErrors]);
  
  return {
    isValid: validationErrors.length === 0,
    validationErrors,
    invalidNodeIds
  };
};