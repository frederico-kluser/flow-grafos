import React, { memo } from 'react';
import { GraphNode } from '../../../../components/organisms/GraphNode';
import { NodeData, ConnectionDraft } from '../../types';
import { ViewportTransform } from '../../../../shared/types/common';

interface GraphNodeLayerProps {
  nodes: NodeData[];
  transform: ViewportTransform;
  selectedNodeIds: Set<string>;
  draggingNodeId: string | null;
  connectionDraft: ConnectionDraft | null;
  validationErrors: Array<{ id: string; message: string }>;
  isSimulating: boolean;
  transitionDuration: number;
  incomingConnectionsMap: Map<string, boolean>;
  
  onNodeMouseDown: (e: React.MouseEvent, id: string) => void;
  onNodeDoubleClick: (e: React.MouseEvent, node: NodeData) => void;
  onHandleMouseUp: (e: React.MouseEvent, nodeId: string, index: number, side: 'top'|'bottom'|'left'|'right') => void;
  onHandleMouseDown: (e: React.MouseEvent, nodeId: string, index: number, side: 'top'|'bottom'|'left'|'right') => void;
  onContextMenu: (e: React.MouseEvent, id: string) => void;
}

export const GraphNodeLayer = memo(({
  nodes, transform, selectedNodeIds, draggingNodeId, connectionDraft,
  validationErrors, isSimulating, transitionDuration, incomingConnectionsMap,
  onNodeMouseDown, onNodeDoubleClick, onHandleMouseUp, onHandleMouseDown, onContextMenu
}: GraphNodeLayerProps) => {

  return (
    <div 
      className="absolute top-0 left-0 w-full h-full origin-top-left pointer-events-none"
      style={{ transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.zoom})` }}
    >
      <div className="pointer-events-auto">
        {nodes.map((node) => {
          const errorObj = validationErrors.find(e => e.id === node.id);
          const isInvalid = !!errorObj && !isSimulating;
          
          const nodeToRender = isInvalid 
            ? { ...node, badges: { ...node.badges, error: true, count: 1, errorMessage: errorObj.message } } 
            : node;

          return (
            <GraphNode
              key={node.id}
              node={nodeToRender}
              isSelected={selectedNodeIds.has(node.id)}
              isDragging={draggingNodeId === node.id}
              transitionDuration={transitionDuration}
              hasIncomingConnection={incomingConnectionsMap.has(node.id)}
              connectionDraft={connectionDraft}
              onMouseDown={onNodeMouseDown}
              onDoubleClick={onNodeDoubleClick}
              onHandleMouseUp={onHandleMouseUp}
              onHandleMouseDown={onHandleMouseDown}
              onContextMenu={onContextMenu}
            />
          );
        })}
      </div>
    </div>
  );
});

GraphNodeLayer.displayName = 'GraphNodeLayer';