import React, { memo } from 'react';
import { Edge } from '../../../../components/molecules/Edge';
import { EdgeData, NodeData, EditorMode, ConnectionDraft } from '../../types';
import { ViewportTransform } from '../../../../shared/types/common';
import { getHandlePosition } from '../../utils/layout';
import { BLOCK_REGISTRY } from '../../config/blocks';

interface GraphCanvasLayerProps {
  nodes: NodeData[];
  edges: EdgeData[];
  transform: ViewportTransform;
  mode: EditorMode;
  selectedEdgeId: string | null;
  connectionDraft: ConnectionDraft | null;
  transitionDuration: number;
  isSimulating: boolean;
  isDraggingNode: boolean;
  onEdgeSelect: (e: React.MouseEvent, id: string) => void;
  onEdgeDelete: (id: string) => void;
}

export const GraphCanvasLayer = memo(({
  nodes, edges, transform, mode, selectedEdgeId, connectionDraft,
  transitionDuration, isSimulating, isDraggingNode, onEdgeSelect, onEdgeDelete
}: GraphCanvasLayerProps) => {

  const resolveHandlePos = (node: NodeData, side: any, index: number) => {
    const def = BLOCK_REGISTRY[node.type];
    let count = 0;
    
    // Robust fallback logic for handles
    if (side === 'left') count = node.handles?.left ?? node.inputs ?? def?.connectors.left ?? 1;
    else if (side === 'right') count = node.handles?.right ?? node.outputs ?? def?.connectors.right ?? 1;
    else if (side === 'top') count = node.handles?.top ?? def?.connectors.top ?? 1;
    else if (side === 'bottom') count = node.handles?.bottom ?? def?.connectors.bottom ?? 1;

    // Force at least 1 if it's a MindMap node to prevent disappearance
    if (count === 0 && node.type === 'mindmap_node') count = 1;

    return getHandlePosition(node, side, index, count);
  };

  return (
    <div 
      className="absolute top-0 left-0 w-full h-full origin-top-left pointer-events-none" 
      style={{ transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.zoom})` }}
    >
      <svg className="absolute top-0 left-0 overflow-visible w-full h-full pointer-events-none">
        {edges.map((edge) => {
          const source = nodes.find((n) => n.id === edge.source);
          const target = nodes.find((n) => n.id === edge.target);
          if (!source || !target) return null;
          
          const isOmni = mode === 'mindmap'; 
          let sSide: any = edge.sourceHandleSide || (isOmni ? 'right' : 'right');
          let tSide: any = edge.targetHandleSide || (isOmni ? 'left' : 'left');

          const start = resolveHandlePos(source, sSide, edge.sourceHandle);
          const end = resolveHandlePos(target, tSide, edge.targetHandle);

          return (
            <Edge
              key={edge.id}
              id={edge.id}
              source={start}
              target={end}
              sourceSide={sSide}
              targetSide={tSide}
              mode={mode}
              isSelected={selectedEdgeId === edge.id}
              transitionDuration={transitionDuration}
              enableTransition={!isDraggingNode}
              isExecuting={isSimulating && source.status === 'success'}
              color={edge.color}
              onSelect={onEdgeSelect}
              onDelete={onEdgeDelete}
            />
          );
        })}
        
        {connectionDraft && (() => {
          const anchorNode = nodes.find((n) => n.id === connectionDraft.sourceNodeId);
          if (!anchorNode) return null;
          
          const anchorPos = resolveHandlePos(anchorNode, connectionDraft.sourceSide, connectionDraft.sourceHandleIndex);
          return (
            <Edge
              source={anchorPos}
              target={connectionDraft.currentPosition}
              sourceSide={connectionDraft.sourceSide}
              targetSide={connectionDraft.sourceSide === 'left' ? 'right' : 'left'}
              mode={mode}
              isDraft
              enableTransition={false}
            />
          );
        })()}
      </svg>
    </div>
  );
});

GraphCanvasLayer.displayName = 'GraphCanvasLayer';