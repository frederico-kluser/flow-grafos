import React, { memo } from 'react';
import { Handle } from '../atoms/Handle';
import { HANDLE_SPACING } from '../../shared/constants/layout';
import { ConnectionDraft } from '../../features/graph/types';

interface NodeHandleListProps {
  nodeId: string;
  count: number;
  side: 'left' | 'right' | 'top' | 'bottom';
  nodeWidth: number;
  nodeHeight: number;
  isConnecting: boolean;
  connectionDraft: ConnectionDraft | null;
  onHandleMouseDown?: (e: React.MouseEvent, nodeId: string, index: number, side: 'top'|'bottom'|'left'|'right') => void;
  onHandleMouseUp?: (e: React.MouseEvent, nodeId: string, index: number, side: 'top'|'bottom'|'left'|'right') => void;
  isOmniDirectional?: boolean;
}

export const NodeHandleList = memo(({
  nodeId, count, side, nodeWidth, nodeHeight, isConnecting,
  connectionDraft, onHandleMouseDown, onHandleMouseUp, isOmniDirectional = false
}: NodeHandleListProps) => {
  
  if (count === 0) return null;

  const stackSize = (count - 1) * HANDLE_SPACING;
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

        if (side === 'left' || side === 'right') finalY += offset;
        else finalX += offset;

        let isValidTarget = false;
        if (isConnecting && connectionDraft?.sourceNodeId !== nodeId) {
            if (isOmniDirectional) isValidTarget = true;
            else {
                if (connectionDraft?.startType === 'source' && side === 'left') isValidTarget = true;
                if (connectionDraft?.startType === 'target' && side === 'right') isValidTarget = true;
            }
        }

        const isConnectionStart = isConnecting && 
                                  connectionDraft?.sourceNodeId === nodeId && 
                                  connectionDraft?.sourceHandleIndex === i &&
                                  connectionDraft.sourceSide === side;

        return (
          <div 
            key={`${side}-${i}`} 
            className="absolute z-50 pointer-events-none" 
            style={{ left: `${finalX}px`, top: `${finalY}px` }}
          >
             <div className="pointer-events-auto">
                <Handle
                    side={side} nodeId={nodeId} index={i}
                    isConnecting={isConnecting} isValidTarget={isValidTarget} isConnectionStart={isConnectionStart}
                    onMouseDown={(e, nid, idx, s) => onHandleMouseDown && onHandleMouseDown(e, nid, idx, s)}
                    onMouseUp={(e, nid, idx, s) => onHandleMouseUp && onHandleMouseUp(e, nid, idx, s)}
                />
             </div>
          </div>
        );
      })}
    </>
  );
});
NodeHandleList.displayName = 'NodeHandleList';