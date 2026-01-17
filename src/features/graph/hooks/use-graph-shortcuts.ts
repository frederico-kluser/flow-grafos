import { useEffect, useRef } from 'react';
import { NodeData, EdgeData } from '../types';
import { generateId } from '../../../shared/utils/id-generator';
import { findSmartPosition } from '../layout/mindmap-algorithm';

const CLIPBOARD_KEY = 'flow-grafos-clipboard';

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
  setEdges?: (updater: (edges: EdgeData[]) => EdgeData[]) => void;
  pushSnapshot?: () => void;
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
  setEdges,
  pushSnapshot,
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

      // --- COPY / PASTE SHORTCUTS ---

      // COPY (Ctrl+C / Cmd+C)
      if ((e.ctrlKey || e.metaKey) && e.key === 'c') {
        if (selectedNodeIds.size > 0) {
          e.preventDefault();

          // Get selected nodes data
          const selectedNodes = nodes.filter(n => selectedNodeIds.has(n.id));

          // Get edges between selected nodes
          const selectedEdges = edges.filter(edge =>
            selectedNodeIds.has(edge.source) && selectedNodeIds.has(edge.target)
          );

          // Store in localStorage (more reliable than clipboard for complex objects)
          const clipboardData = {
            nodes: selectedNodes,
            edges: selectedEdges,
            timestamp: Date.now()
          };

          localStorage.setItem(CLIPBOARD_KEY, JSON.stringify(clipboardData));
        }
        return;
      }

      // PASTE (Ctrl+V / Cmd+V)
      if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
        e.preventDefault();

        const clipboardRaw = localStorage.getItem(CLIPBOARD_KEY);
        if (!clipboardRaw) return;

        try {
          const clipboardData = JSON.parse(clipboardRaw);
          const { nodes: copiedNodes, edges: copiedEdges } = clipboardData as {
            nodes: NodeData[],
            edges: EdgeData[]
          };

          if (!copiedNodes || copiedNodes.length === 0) return;

          // Take snapshot before paste for undo support
          if (pushSnapshot) pushSnapshot();

          // Create a map from old IDs to new IDs
          const idMap = new Map<string, string>();
          copiedNodes.forEach(node => {
            idMap.set(node.id, generateId());
          });

          // Calculate offset for pasted nodes
          const offset = 50;

          // Create new nodes with new IDs and offset positions
          const newNodes: NodeData[] = copiedNodes.map(node => ({
            ...node,
            id: idMap.get(node.id)!,
            position: {
              x: node.position.x + offset,
              y: node.position.y + offset
            }
          }));

          // Create new edges with updated IDs
          const newEdges: EdgeData[] = copiedEdges.map(edge => ({
            ...edge,
            id: generateId(),
            source: idMap.get(edge.source)!,
            target: idMap.get(edge.target)!
          }));

          // Add all new nodes at once using updateNodes
          updateNodes(prev => [...prev, ...newNodes]);

          // Add all new edges at once if setEdges is available
          if (setEdges && newEdges.length > 0) {
            setEdges(prev => [...prev, ...newEdges]);
          }

          // Select the newly pasted nodes
          setSelectedNodeIds(new Set(newNodes.map(n => n.id)));

          // Update clipboard with new positions for sequential paste
          const updatedClipboardData = {
            nodes: newNodes,
            edges: newEdges,
            timestamp: Date.now()
          };
          localStorage.setItem(CLIPBOARD_KEY, JSON.stringify(updatedClipboardData));
        } catch (err) {
          console.error('Failed to paste nodes:', err);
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
    removeNodes, removeEdge, addNode, addEdge, updateNodes, setEdges, pushSnapshot,
    canUndo, undo, canRedo, redo, clearSelection, setSelectedNodeIds
  ]);
};