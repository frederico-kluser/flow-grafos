
import { useEffect } from 'react';

interface UseGraphShortcutsProps {
  selectedNodeIds: Set<string>;
  selectedEdgeId: string | null;
  removeNodes: (ids: string[]) => void;
  removeEdge: (id: string) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  clearSelection: () => void;
}

/**
 * Manages global keyboard shortcuts for the Graph Editor.
 * Handles Delete, Backspace, Undo (Ctrl+Z), and Redo (Ctrl+Y).
 */
export const useGraphShortcuts = ({
  selectedNodeIds,
  selectedEdgeId,
  removeNodes,
  removeEdge,
  undo,
  redo,
  canUndo,
  canRedo,
  clearSelection
}: UseGraphShortcutsProps) => {

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 1. Guard Clause: Ignore if user is typing in an input field
      const activeEl = document.activeElement;
      const isInput = activeEl instanceof HTMLInputElement || 
                      activeEl instanceof HTMLTextAreaElement || 
                      (activeEl instanceof HTMLElement && activeEl.isContentEditable);
      
      if (isInput) return;

      // 2. Delete / Backspace
      if (e.key === 'Delete' || e.key === 'Backspace') {
        let actionTaken = false;

        if (selectedNodeIds.size > 0) {
          e.preventDefault();
          removeNodes(Array.from(selectedNodeIds));
          actionTaken = true;
        }
        
        if (selectedEdgeId) {
           e.preventDefault();
           removeEdge(selectedEdgeId);
           actionTaken = true;
        }

        if (actionTaken) clearSelection();
      }

      // 3. Undo (Ctrl+Z or Cmd+Z)
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
         e.preventDefault();
         if (canUndo) undo();
      }

      // 4. Redo (Ctrl+Y or Ctrl+Shift+Z or Cmd+Shift+Z)
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'Z'))) {
         e.preventDefault();
         if (canRedo) redo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedNodeIds, selectedEdgeId, removeNodes, removeEdge, canUndo, undo, canRedo, redo, clearSelection]);
};
