import React, { memo } from 'react';
import { Handle } from '../atoms/Handle';
import { HANDLE_SPACING } from '../../utils/layoutConstants';
import { ConnectionDraft } from '../../types';

interface NodeHandleListProps {
  nodeId: string;
  count: number;
  side: 'left' | 'right' | 'top' | 'bottom';
  nodeWidth: number;
  nodeHeight: number;
  isConnecting: boolean;
  connectionDraft: ConnectionDraft | null;
  onHandleClick: (e: React.MouseEvent, nodeId: string, index: number, type: 'source' | 'target') => void;
  isOmniDirectional?: boolean; // If true, all handles are universal
}

/**
 * Renders a list of handles on a specific side of the node.
 */
export const NodeHandleList = memo(({
  nodeId,
  count,
  side,
  nodeWidth,
  nodeHeight,
  isConnecting,
  connectionDraft,
  onHandleClick,
  isOmniDirectional = false
}: NodeHandleListProps) => {
  
  if (count === 0) return null;

  // Calculate stack dimensions
  const stackSize = (count - 1) * HANDLE_SPACING;

  // Determine starting position relative to the node's top-left (0,0) inside the div
  let startX = 0;
  let startY = 0;

  if (side === 'left') {
    startX = 0;
    startY = (nodeHeight / 2) - (stackSize / 2);
  } else if (side === 'right') {
    startX = nodeWidth;
    startY = (nodeHeight / 2) - (stackSize / 2);
  } else if (side === 'top') {
    startX = (nodeWidth / 2) - (stackSize / 2);
    startY = 0;
  } else if (side === 'bottom') {
    startX = (nodeWidth / 2) - (stackSize / 2);
    startY = nodeHeight;
  }

  return (
    <>
      {Array.from({ length: count }).map((_, i) => {
        const offset = i * HANDLE_SPACING;
        
        let finalX = startX;
        let finalY = startY;

        if (side === 'left' || side === 'right') {
           finalY += offset;
        } else {
           finalX += offset;
        }

        // Logic for highlighting targets
        let isValidTarget = false;
        
        if (isConnecting && connectionDraft?.sourceNodeId !== nodeId) {
            if (isOmniDirectional) {
                // In MindMap mode, anything connects to anything (except self)
                isValidTarget = true;
            } else {
                // Flow mode logic
                // If dragging from Source (Right), we need Target (Left)
                if (connectionDraft?.startType === 'source' && side === 'left') isValidTarget = true;
                // If dragging from Target (Left), we need Source (Right)
                if (connectionDraft?.startType === 'target' && side === 'right') isValidTarget = true;
            }
        }

        // Is this specific handle the one currently being dragged from?
        const isConnectionStart = isConnecting && 
                                  connectionDraft?.sourceNodeId === nodeId && 
                                  connectionDraft?.sourceHandleIndex === i &&
                                  connectionDraft.sourceSide === side;

        // Visual Mapping: 
        // Flow Mode: Left=Input(Target), Right=Output(Source)
        // MindMap Mode: All are Universal
        let handleType: 'input' | 'output' = 'output'; 
        if (!isOmniDirectional && side === 'left') handleType = 'input';

        return (
          <div 
            key={`${side}-${i}`} 
            className="absolute z-50"
            style={{ left: `${finalX}px`, top: `${finalY}px` }}
          >
             <Handle
                type={handleType}
                nodeId={nodeId}
                index={i}
                isConnecting={isConnecting}
                isValidTarget={isValidTarget}
                isConnectionStart={isConnectionStart}
                onClick={(e, nid, idx) => {
                    // Normalize the click event to 'source' or 'target' for the parent handler
                    // In MindMap, we just say 'universal' or treat everything as source/target dynamically
                    const logicalType = isOmniDirectional ? 'universal' : (side === 'left' ? 'target' : 'source');
                    // We pass the side info encoded or handle it in parent. 
                    // To avoid changing Handle signature too much, we pass standard args, 
                    // but the parent 'GraphNode' wraps this.
                    // Actually, let's fix Handle click in parent.
                    onHandleClick(e, nid, idx, logicalType as any); 
                }}
              />
          </div>
        );
      })}
    </>
  );
});

NodeHandleList.displayName = 'NodeHandleList';