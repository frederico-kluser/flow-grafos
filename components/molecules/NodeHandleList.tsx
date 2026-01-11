import React, { memo } from 'react';
import { Handle } from '../atoms/Handle';
import { HANDLE_SPACING } from '../../utils/layoutConstants';
import { ConnectionDraft } from '../../types';

interface NodeHandleListProps {
  nodeId: string;
  count: number;
  type: 'input' | 'output';
  totalHeight: number;
  hasFooter: boolean;
  isConnecting: boolean;
  connectionDraft: ConnectionDraft | null;
  onHandleClick: (e: React.MouseEvent, nodeId: string, index: number, type: 'source' | 'target') => void;
}

/**
 * Renders a vertical list of handles distributed along the center of the node.
 */
export const NodeHandleList = memo(({
  nodeId,
  count,
  type,
  totalHeight,
  isConnecting,
  connectionDraft,
  onHandleClick
}: NodeHandleListProps) => {
  
  if (count === 0) return null;

  // Calculate Center Y relative to the node
  const centerY = totalHeight / 2;

  // Calculate total stack height
  const stackHeight = (count - 1) * HANDLE_SPACING;
  
  // Starting Top position relative to the node
  const startTop = centerY - (stackHeight / 2);

  return (
    <>
      {Array.from({ length: count }).map((_, i) => {
        // Calculate Top Offset (CSS)
        const topPos = startTop + (i * HANDLE_SPACING);

        const isHandleSource = type === 'output'; // This handle is a Source/Output
        const isHandleTarget = type === 'input';  // This handle is a Target/Input
        
        // Logic for highlighting:
        // 1. If we started dragging from a SOURCE (Output), we highlight TARGETS (Inputs).
        // 2. If we started dragging from a TARGET (Input), we highlight SOURCES (Outputs).
        // 3. Must not be the same node.

        let isValidTarget = false;

        if (isConnecting && connectionDraft?.sourceNodeId !== nodeId) {
           if (connectionDraft?.startType === 'source') {
              // Standard: Dragging from Output -> Looking for Input
              isValidTarget = isHandleTarget;
           } else if (connectionDraft?.startType === 'target') {
              // Reverse: Dragging from Input -> Looking for Output
              isValidTarget = isHandleSource;
           }
        }

        // Is this specific handle the one currently being dragged from?
        const isConnectionStart = isConnecting && 
                                  connectionDraft?.sourceNodeId === nodeId && 
                                  connectionDraft?.sourceHandleIndex === i &&
                                  (
                                    (connectionDraft.startType === 'source' && isHandleSource) ||
                                    (connectionDraft.startType === 'target' && isHandleTarget)
                                  );

        return (
          <div 
            key={`${type}-${i}`} 
            className="absolute z-50"
            style={{ 
              top: `${topPos}px`,
              // Position on left or right edge
              [isHandleTarget ? 'left' : 'right']: 0 
            }}
          >
             <Handle
                type={type}
                nodeId={nodeId}
                index={i}
                isConnecting={isConnecting}
                isValidTarget={isValidTarget}
                isConnectionStart={isConnectionStart}
                onClick={onHandleClick}
              />
          </div>
        );
      })}
    </>
  );
});

NodeHandleList.displayName = 'NodeHandleList';