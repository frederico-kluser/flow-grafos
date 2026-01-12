import { useState, useCallback } from 'react';

interface HistoryState<T> {
  past: T[];
  future: T[];
}

/**
 * Generic hook for managing Undo/Redo history stacks.
 * 
 * @param initialPresent - The initial state of the data.
 * @returns Object containing history actions and status.
 */
export const useUndoRedo = <T>(initialPresent: T) => {
  const [history, setHistory] = useState<HistoryState<T>>({
    past: [],
    future: []
  });

  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;

  /**
   * Captures the current state into the 'past' stack.
   * Call this BEFORE making a state change.
   */
  const takeSnapshot = useCallback((current: T) => {
    setHistory(prev => ({
      past: [...prev.past, current],
      future: [] // New action clears redo stack
    }));
  }, []);

  /**
   * Reverts to the previous state.
   * @param current - The current state (to be pushed to future).
   * @returns The state to restore, or null if nothing to undo.
   */
  const undo = useCallback((current: T): T | null => {
    if (history.past.length === 0) return null;

    const previous = history.past[history.past.length - 1];
    const newPast = history.past.slice(0, history.past.length - 1);

    setHistory({
      past: newPast,
      future: [current, ...history.future]
    });

    return previous;
  }, [history]);

  /**
   * Re-applies a future state.
   * @param current - The current state (to be pushed to past).
   * @returns The state to restore, or null if nothing to redo.
   */
  const redo = useCallback((current: T): T | null => {
    if (history.future.length === 0) return null;

    const next = history.future[0];
    const newFuture = history.future.slice(1);

    setHistory({
      past: [...history.past, current],
      future: newFuture
    });

    return next;
  }, [history]);

  /**
   * Clears history, useful when loading a new file.
   */
  const clearHistory = useCallback(() => {
    setHistory({ past: [], future: [] });
  }, []);

  return {
    takeSnapshot,
    undo,
    redo,
    clearHistory,
    canUndo,
    canRedo
  };
};