
import { useState } from 'react';
import {
  generateMindMapStructure,
  generateNodeModifications,
  isModificationCommand,
  AIInteractiveResponse,
  AIPlanOption,
  AIModificationResponse,
  GeminiBillingError
} from '../features/ai/gemini';
import { NodeData, EdgeData } from '../features/graph/types';
import { calculateAutoLayout } from '../features/graph/utils/auto-layout';
import { ViewportTransform } from '../shared/types/common';

export type AIGenerationError = 'billing' | 'generic' | null;

interface UseAIGenerationProps {
  nodes: NodeData[];
  edges: EdgeData[];
  setGraph: (nodes: NodeData[], edges: EdgeData[]) => void;
  updateNodeData: (id: string, updates: Partial<NodeData>) => void;
  setTransform: (transform: ViewportTransform) => void;
  language: string;
}

export const useAIGeneration = ({
  nodes,
  edges,
  setGraph,
  updateNodeData,
  setTransform,
  language
}: UseAIGenerationProps) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<AIGenerationError>(null);

  const clearError = () => setGenerationError(null);

  const generatePlan = async (prompt: string): Promise<AIInteractiveResponse | null> => {
    setIsGenerating(true);
    setGenerationError(null);

    try {
      // Check if this is a modification command
      if (isModificationCommand(prompt) && nodes.length > 0) {
        const modResponse = await generateNodeModifications(prompt, nodes, language);
        setIsGenerating(false);

        // Return as AIInteractiveResponse with modification flag
        return {
          question: modResponse.reasoning,
          options: [],
          isFinal: true,
          isModification: true,
          modifications: modResponse.modifications
        };
      }

      // Otherwise, generate new mind map structure
      const response = await generateMindMapStructure(prompt, nodes, edges, language);
      setIsGenerating(false);
      return response;
    } catch (error) {
      console.error("AI Generation failed:", error);
      setIsGenerating(false);

      if (error instanceof GeminiBillingError) {
        setGenerationError('billing');
      } else {
        setGenerationError('generic');
      }
      return null;
    }
  };

  const applyModifications = (modifications: AIInteractiveResponse['modifications']) => {
    if (!modifications) return;

    // Apply each modification to the corresponding node
    modifications.forEach(mod => {
      const updates: Partial<NodeData> = {};

      if (mod.color) {
        updates.color = mod.color;
      }

      if (mod.shape) {
        updates.data = {
          ...nodes.find(n => n.id === mod.nodeId)?.data,
          shape: mod.shape
        };
      }

      if (Object.keys(updates).length > 0) {
        updateNodeData(mod.nodeId, updates);
      }
    });
  };

  const applyPlan = async (option: AIPlanOption) => {
    // 1. Merge Nodes
    // We use a Map to ensure we don't duplicate IDs if the AI suggests existing ones
    const nodeMap = new Map(nodes.map(n => [n.id, n]));
    option.nodes.forEach(n => nodeMap.set(n.id, n));
    const mergedNodes = Array.from(nodeMap.values());

    // 2. Merge Edges
    const edgeMap = new Map(edges.map(e => [e.id, e]));
    option.edges.forEach(e => edgeMap.set(e.id, e));
    const mergedEdges = Array.from(edgeMap.values());

    // 3. Auto Layout
    // Re-layout the entire map to accommodate new branches nicely
    const layoutNodes = calculateAutoLayout(mergedNodes, mergedEdges, 'mindmap');

    // 4. Update State (Atomic update)
    setGraph(layoutNodes, mergedEdges);

    // 5. Auto-Center Camera on the New Content
    if (layoutNodes.length > 0) {
        // Calculate Bounding Box
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        
        layoutNodes.forEach(n => {
            if (n.position.x < minX) minX = n.position.x;
            if (n.position.y < minY) minY = n.position.y;
            if (n.position.x + n.width > maxX) maxX = n.position.x + n.width;
            if (n.position.y + n.height > maxY) maxY = n.position.y + n.height;
        });

        if (minX !== Infinity) {
            // Add some padding
            const padding = 100;
            minX -= padding;
            minY -= padding;
            maxX += padding;
            maxY += padding;

            const graphWidth = maxX - minX;
            const graphHeight = maxY - minY;
            const graphCenterX = minX + (graphWidth / 2);
            const graphCenterY = minY + (graphHeight / 2);

            // Screen Dimensions (Default fallbacks if window not available)
            const screenW = window.innerWidth || 1920;
            const screenH = window.innerHeight || 1080;

            // Calculate Zoom to Fit (with limits)
            // We want the content to fit, but not be microscopic. 
            // Max zoom 1 (100%), Min zoom 0.2 (20%)
            const zoomX = screenW / graphWidth;
            const zoomY = screenH / graphHeight;
            let targetZoom = Math.min(zoomX, zoomY, 1); 
            targetZoom = Math.max(targetZoom, 0.2); 

            // Calculate Pan to Center
            // Formula: Pan = ScreenCenter - (WorldCenter * Zoom)
            const targetX = (screenW / 2) - (graphCenterX * targetZoom);
            const targetY = (screenH / 2) - (graphCenterY * targetZoom);

            // Apply
            setTransform({
                x: targetX,
                y: targetY,
                zoom: targetZoom
            });
        }
    }
    
    return null; 
  };

  return { generatePlan, applyPlan, applyModifications, isGenerating, generationError, clearError };
};
