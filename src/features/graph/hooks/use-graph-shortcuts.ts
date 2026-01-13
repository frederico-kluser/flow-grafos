import { useEffect } from 'react';
import { NodeData, EdgeData } from '../types';
import { generateId } from '../../../shared/utils/id-generator';
import { findSmartPosition } from '../layout/mindmap-algorithm';

interface UseGraphShortcutsProps {
  nodes: NodeData[];
  edges: EdgeData[];
  selectedNodeIds: Set<string>;
  selectedEdgeId: string | null;
  removeNodes: (ids: string[]) => void;
  removeEdge: (id: string) => void;
  addNode: (node: NodeData) => void;
  addEdge: (draft: any, targetId: string, targetIdx: number, targetSide?: any) => void;
  updateNodes: (updater: (nodes: NodeData[]) => NodeData[]) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  clearSelection: () => void;
  setSelectedNodeIds: (ids: Set<string>) => void;
}

/**
 * Manages global keyboard shortcuts for the Graph Editor.
 * Handles Delete, Backspace, Undo (Ctrl+Z), Redo (Ctrl+Y), and Rapid Creation (Tab/Enter).
 */
export const useGraphShortcuts = ({
  nodes,
  edges,
  selectedNodeIds,
  selectedEdgeId,
  removeNodes,
  removeEdge,
  addNode,
  addEdge,
  updateNodes,
  undo,
  redo,
  canUndo,
  canRedo,
  clearSelection,
  setSelectedNodeIds
}: UseGraphShortcutsProps) => {

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 1. Guard Clause: Ignore if user is typing in an input field
      const activeEl = document.activeElement;
      const isInput = activeEl instanceof HTMLInputElement || 
                      activeEl instanceof HTMLTextAreaElement || 
                      (activeEl instanceof HTMLElement && activeEl.isContentEditable);
      
      if (isInput) return;

      // --- RAPID CREATION SHORTCUTS ---

      // 2. TAB: Create Child Node
      if (e.key === 'Tab' && selectedNodeIds.size === 1) {
        e.preventDefault(); // Prevent focus change
        const parentId = Array.from(selectedNodeIds)[0];
        const parentNode = nodes.find(n => n.id === parentId);
        
        if (parentNode) {
            const newNodeId = generateId();
            // Determine smart position (default to right)
            const pos = findSmartPosition(nodes, parentNode, 'right');
            
            const newNode: NodeData = {
                id: newNodeId,
                type: 'mindmap_node',
                label: 'New Child',
                position: pos,
                width: 256,
                height: 100,
                handles: { top: 1, bottom: 1, left: 1, right: 1 },
                inputs: 0, outputs: 0,
                color: parentNode.color // Inherit color
            };

            addNode(newNode);
            
            // Connect Parent -> Child
            // Mindmap usually connects Right of Parent to Left of Child
            addEdge(
                { source: parentId, sourceHandle: 0, sourceHandleSide: 'right' },
                newNodeId,
                0,
                'left'
            );

            // Select the new node to keep the flow going
            setSelectedNodeIds(new Set([newNodeId]));
        }
        return;
      }

      // 3. ENTER: Create Sibling Node
      if (e.key === 'Enter' && selectedNodeIds.size === 1) {
        e.preventDefault();
        const currentId = Array.from(selectedNodeIds)[0];
        const currentNode = nodes.find(n => n.id === currentId);

        if (currentNode) {
            // Find parent edge to determine "Sibling" context
            const incomingEdge = edges.find(edge => edge.target === currentId);
            
            let parentId = incomingEdge ? incomingEdge.source : null;
            let parentNode = parentId ? nodes.find(n => n.id === parentId) : null;

            // Calculate position: Just below the current node
            // If we have auto-layout later, this gets fixed, but for now simple offset
            const pos = {
                x: currentNode.position.x,
                y: currentNode.position.y + currentNode.height + 50 // Vertical gap
            };

            const newNodeId = generateId();
            const newNode: NodeData = {
                id: newNodeId,
                type: 'mindmap_node',
                label: 'New Topic',
                position: pos,
                width: 256,
                height: 100,
                handles: { top: 1, bottom: 1, left: 1, right: 1 },
                inputs: 0, outputs: 0,
                color: currentNode.color // Inherit sibling color
            };

            addNode(newNode);

            if (parentNode) {
                // Connect same Parent -> New Sibling
                // Re-use the side the parent used for the current node
                const sourceSide = incomingEdge?.sourceHandleSide || 'right';
                const targetSide = incomingEdge?.targetHandleSide || 'left';

                addEdge(
                    { source: parentNode.id, sourceHandle: 0, sourceHandleSide: sourceSide },
                    newNodeId,
                    0,
                    targetSide
                );
            }

            // Select the new node
            setSelectedNodeIds(new Set([newNodeId]));
        }
        return;
      }

      // --- STANDARD SHORTCUTS ---

      // 4. Delete / Backspace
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

      // 5. Undo (Ctrl+Z or Cmd+Z)
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
         e.preventDefault();
         if (canUndo) undo();
      }

      // 6. Redo (Ctrl+Y or Ctrl+Shift+Z or Cmd+Shift+Z)
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'Z'))) {
         e.preventDefault();
         if (canRedo) redo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    nodes, edges, selectedNodeIds, selectedEdgeId, 
    removeNodes, removeEdge, addNode, addEdge, updateNodes, 
    canUndo, undo, canRedo, redo, clearSelection, setSelectedNodeIds
  ]);
};