import { useState, useEffect } from 'react';
import { EditorMode, NodeData, EdgeData, ViewportTransform } from '../types';
import { generateId } from '../../../shared/utils/id-generator';

interface UseGraphModeProps {
  nodes: NodeData[];
  edges: EdgeData[];
  viewport: ViewportTransform;
  loadGraph: (data: any) => void;
  setTransform: (transform: ViewportTransform) => void;
}

/**
 * Manages the single editor mode (Mind Map) and ensures initialization.
 */
export const useGraphMode = ({ nodes, loadGraph, setTransform }: UseGraphModeProps) => {
  // Always Mind Map
  const mode: EditorMode = 'mindmap';

  // Ensure we start with a root node if empty
  useEffect(() => {
    if (nodes.length === 0) {
        const rootId = generateId();
        const rootNode: NodeData = {
          id: rootId,
          type: 'mindmap_node',
          label: 'Central Topic',
          position: { x: 0, y: 0 },
          width: 256,
          height: 100,
          handles: { top: 1, bottom: 1, left: 1, right: 1 },
          inputs: 0, outputs: 0
        };
        
        const centerView = { x: window.innerWidth/2 - 128, y: window.innerHeight/2 - 50, zoom: 1 };

        loadGraph({
          version: "1.0.0",
          metadata: { name: "New Mind Map", createdAt: Date.now(), lastModified: Date.now() },
          viewport: centerView,
          nodes: [rootNode],
          edges: [],
          mode: 'mindmap'
        });
        setTransform(centerView);
    }
  }, []); // Run once on mount

  // No-op functions kept to satisfy interface if needed, or removed if logic is cleaned up in Editor
  const switchMode = () => {}; 
  const clearSessionMemory = () => {};
  const snapshotSession = () => {};
  const setMode = () => {};

  return {
    mode,
    setMode,
    switchMode,
    clearSessionMemory,
    snapshotSession
  };
};