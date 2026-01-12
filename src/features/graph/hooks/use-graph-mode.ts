import { useState, useEffect, useCallback } from 'react';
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
 * Manages the single editor mode (Mind Map).
 * Simplified to let GraphEditor handle the initial load/center logic.
 */
export const useGraphMode = ({ nodes, loadGraph, setTransform }: UseGraphModeProps) => {
  // Always Mind Map
  const mode: EditorMode = 'mindmap';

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
