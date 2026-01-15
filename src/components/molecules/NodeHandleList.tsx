
import React, { memo } from 'react';
import { Handle } from '../atoms/Handle';
import { HANDLE_SPACING } from '../../shared/constants/layout';
import { ConnectionDraft } from '../../features/graph/types';

interface NodeHandleListProps {
  nodeId: string;
  count: number;
  side: 'left' | 'right' | 'top' | 'bottom';
  nodeWidth: number; // Kept for compatibility but unused for positioning now
  nodeHeight: number; // Kept for compatibility but unused for positioning now
  isConnecting: boolean;
  connectionDraft: ConnectionDraft | null;
  onHandleMouseDown?: (e: React.MouseEvent, nodeId: string, index: number, side: 'top'|'bottom'|'left'|'right') => void;
  onHandleMouseUp?: (e: React.MouseEvent, nodeId: string, index: number, side: 'top'|'bottom'|'left'|'right') => void;
  isOmniDirectional?: boolean;
}

export const NodeHandleList = memo(({
  nodeId, count, side, isConnecting,
  connectionDraft, onHandleMouseDown, onHandleMouseUp, isOmniDirectional = false
}: NodeHandleListProps) => {
  
  if (count === 0) return null;

  return (
    <>
      {Array.from({ length: count }).map((_, i) => {
        // Calculate offset from center to stack multiple handles
        // Example for 3 handles: -30, 0, +30 (if spacing is 30)
        const stackOffset = (i - (count - 1) / 2) * HANDLE_SPACING;

        // CSS Positioning Logic (Percentage based)
        // This ensures the handle sticks to the node edge instantly even during resize
        const style: React.CSSProperties = {
            position: 'absolute',
            zIndex: 50,
            pointerEvents: 'none' // Wrapper shouldn't block, child Handle does
        };

        if (side === 'left') {
            style.left = '0';
            style.top = '50%';
            style.transform = `translate(-50%, calc(-50% + ${stackOffset}px))`;
        } else if (side === 'right') {
            style.left = '100%';
            style.top = '50%';
            style.transform = `translate(-50%, calc(-50% + ${stackOffset}px))`;
        } else if (side === 'top') {
            style.top = '0';
            style.left = '50%';
            style.transform = `translate(calc(-50% + ${stackOffset}px), -50%)`;
        } else if (side === 'bottom') {
            style.top = '100%';
            style.left = '50%';
            style.transform = `translate(calc(-50% + ${stackOffset}px), -50%)`;
        }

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
            style={style}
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
