import React, { memo } from 'react';
import { ConnectionDraft, NodeData } from '../../types';
import { Badge } from '../atoms/Badge';
import { NodeStatus } from '../molecules/NodeStatus';
import { NodeHeader } from '../molecules/NodeHeader';
import { NodeHandleList } from '../molecules/NodeHandleList';
import { useGraphState } from '../../hooks/useGraphState';
import { useNodeResize } from '../../hooks/useNodeResize';
import { NODE_WIDTH } from '../../utils/layoutConstants';

interface GraphNodeProps {
  node: NodeData;
  isSelected: boolean;
  isDragging: boolean;
  transitionDuration: number;
  hasIncomingConnection: boolean;
  connectionDraft: ConnectionDraft | null;
  onMouseDown: (e: React.MouseEvent, id: string) => void;
  onDoubleClick: (e: React.MouseEvent, node: NodeData) => void;
  onHandleClick: (e: React.MouseEvent, nodeId: string, handleIndex: number, type: 'source' | 'target') => void;
  onContextMenu: (e: React.MouseEvent, id: string) => void;
}

/**
 * A professional workflow node component.
 * Features: Atomic composition, Resize Observation, and Exact Handle Positioning.
 */
export const GraphNode = memo(({ 
  node, 
  isSelected, 
  isDragging,
  transitionDuration,
  connectionDraft, 
  onMouseDown, 
  onDoubleClick,
  onHandleClick,
  onContextMenu
}: GraphNodeProps) => {
  
  // Connect to global state to update dimensions
  const { updateNodeData } = useGraphState();
  
  // Monitor DOM size to ensure edges are drawn to the correct height
  const nodeRef = useNodeResize(node.id, (id, data) => {
     updateNodeData(id, data);
  });

  const isConnecting = !!connectionDraft;
  const hasFooter = node.status !== undefined && node.status !== 'idle';
  const isError = node.badges?.error;

  // --- Dynamic Styling Logic ---
  let containerClasses = `absolute flex flex-col rounded-xl shadow-[0_4px_6px_-1px_rgba(0,0,0,0.1),0_2px_4px_-1px_rgba(0,0,0,0.06)] 
    animate-in fade-in zoom-in-95 duration-200 fill-mode-backwards
    transition-transform ease-[cubic-bezier(0.2,0.8,0.2,1)]
    group `;

  // 1. Background & Border
  if (isError) {
    // Error State: Light Red background, Red Border
    containerClasses += " bg-red-50 dark:bg-red-900/20 border-2 border-red-500 dark:border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.3)]";
  } else {
    // Default State: White/Dark Gray background, Gray Border
    containerClasses += " bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700";
  }

  // 2. Selection (Overlay)
  if (isSelected) {
    containerClasses += " ring-2 ring-blue-500 shadow-xl z-50";
  } else if (isDragging) {
    containerClasses += " z-50";
  } else {
    containerClasses += " z-10";
  }

  return (
    <div
      ref={nodeRef}
      className={containerClasses}
      style={{
        transform: `translate(${node.position.x}px, ${node.position.y}px)`,
        width: `${NODE_WIDTH}px`, // Fixed width from constants
        height: 'auto', // Let content define height, ResizeObserver will catch it
        cursor: isDragging ? 'grabbing' : 'grab',
        transitionDuration: isDragging ? '0ms' : `${transitionDuration}ms`
      }}
      onMouseDown={(e) => onMouseDown(e, node.id)}
      onDoubleClick={(e) => onDoubleClick(e, node)}
      onContextMenu={(e) => onContextMenu(e, node.id)}
    >
      {/* Badges Overlay */}
      {node.badges && (
        <>
          <Badge count={node.badges.count} />
          {node.badges.error && (
            <Badge 
              count={1} 
              type="error" 
              title={node.badges.errorMessage || "Error"} 
            />
          )}
        </>
      )}

      {/* 1. Header Molecule */}
      <NodeHeader label={node.label} type={node.type} />

      {/* 2. Body Content (Flexible Height) */}
      <div className="p-4 relative min-h-[60px]">
        <div className="space-y-2">
           <div className={`h-2 w-3/4 rounded ${isError ? 'bg-red-200 dark:bg-red-800/50' : 'bg-gray-100 dark:bg-gray-700'}`} />
           <div className={`h-2 w-1/2 rounded ${isError ? 'bg-red-200 dark:bg-red-800/50' : 'bg-gray-100 dark:bg-gray-700'}`} />
        </div>
      </div>

      {/* 3. Status Footer Molecule */}
      <NodeStatus status={node.status} time={node.executionTime} />

      {/* 4. Active State Animation */}
      {node.status === 'running' && (
        <div className="absolute inset-0 border-2 border-amber-400 rounded-xl animate-pulse pointer-events-none" />
      )}

      {/* 5. Handles (Inputs) */}
      <NodeHandleList 
        nodeId={node.id}
        count={node.inputs}
        type="input"
        totalHeight={node.height}
        hasFooter={hasFooter}
        isConnecting={isConnecting}
        connectionDraft={connectionDraft}
        onHandleClick={onHandleClick}
      />

      {/* 6. Handles (Outputs) */}
      <NodeHandleList 
        nodeId={node.id}
        count={node.outputs}
        type="output"
        totalHeight={node.height}
        hasFooter={hasFooter}
        isConnecting={isConnecting}
        connectionDraft={connectionDraft}
        onHandleClick={onHandleClick}
      />

    </div>
  );
});

GraphNode.displayName = 'GraphNode';