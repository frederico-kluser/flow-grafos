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
  onHandleClick: (e: React.MouseEvent, nodeId: string, index: number, side: 'top'|'bottom'|'left'|'right') => void;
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

        return (
          <div 
            key={`${side}-${i}`} 
            className="absolute z-50 pointer-events-none" // pointer-events-none so wrapper doesn't block, Handle has pointer-events-auto
            style={{ left: `${finalX}px`, top: `${finalY}px` }}
          >
             {/* Handle component needs pointer-events-auto to capture clicks */}
             <div className="pointer-events-auto">
                <Handle
                    side={side}
                    nodeId={nodeId}
                    index={i}
                    isConnecting={isConnecting}
                    isValidTarget={isValidTarget}
                    isConnectionStart={isConnectionStart}
                    onClick={(e, nid, idx, s) => onHandleClick(e, nid, idx, s)}
                />
             </div>
          </div>
        );
      })}
    </>
  );
});

NodeHandleList.displayName = 'NodeHandleList';