import React, { memo } from 'react';
import { Edge } from '../../../../components/molecules/Edge';
import { EdgeData, NodeData, EditorMode, ConnectionDraft } from '../../types';
import { ViewportTransform } from '../../../../shared/types/common';
import { getHandlePosition } from '../../utils/layout';
import { BLOCK_REGISTRY } from '../../config/blocks';
import { getRelativeHandleSide } from '../../../../shared/utils/geometry';

interface GraphCanvasLayerProps {
  nodes: NodeData[]; // All nodes (needed for layout calculation even if hidden)
  visibleEdges: EdgeData[]; // Edges to render
  transform: ViewportTransform;
  mode: EditorMode;
  selectedEdgeId: string | null;
  connectionDraft: ConnectionDraft | null;
  transitionDuration: number;
  isSimulating: boolean;
  isDraggingNode: boolean;
  onEdgeSelect: (e: React.MouseEvent, id: string) => void;
  onEdgeDelete: (id: string) => void;
  onToggleCollapse: (edgeId: string) => void;
}

export const GraphCanvasLayer = memo(({
  nodes, visibleEdges, transform, mode, selectedEdgeId, connectionDraft,
  transitionDuration, isSimulating, isDraggingNode, onEdgeSelect, onEdgeDelete, onToggleCollapse
}: GraphCanvasLayerProps) => {

  const resolveHandlePos = (node: NodeData, side: any, index: number) => {
    const def = BLOCK_REGISTRY[node.type];
    let count = 0;
    
    if (side === 'left') count = node.handles?.left ?? node.inputs ?? def?.connectors.left ?? 1;
    else if (side === 'right') count = node.handles?.right ?? node.outputs ?? def?.connectors.right ?? 1;
    else if (side === 'top') count = node.handles?.top ?? def?.connectors.top ?? 1;
    else if (side === 'bottom') count = node.handles?.bottom ?? def?.connectors.bottom ?? 1;

    if (count === 0 && node.type === 'mindmap_node') count = 1;

    return getHandlePosition(node, side, index, count);
  };

  return (
    <div 
      className="absolute top-0 left-0 w-full h-full origin-top-left pointer-events-none" 
      style={{ transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.zoom})` }}
    >
      <svg className="absolute top-0 left-0 overflow-visible w-full h-full pointer-events-none">
        {visibleEdges.map((edge) => {
          const source = nodes.find((n) => n.id === edge.source);
          const target = nodes.find((n) => n.id === edge.target);
          
          if (!source || !target) return null;
          
          const isOmni = mode === 'mindmap'; 
          
          // DYNAMIC SIDE CALCULATION
          // Instead of trusting the edge data, we calculate the geometric optimal side
          // This creates the effect of the handle "following" the target node
          let sSide: any = edge.sourceHandleSide;
          let tSide: any = edge.targetHandleSide;

          if (isOmni) {
             const targetCenter = { x: target.position.x + target.width/2, y: target.position.y + target.height/2 };
             sSide = getRelativeHandleSide(source.position, targetCenter, { width: source.width, height: source.height });
             
             // For target, it's the opposite logic (target connecting back to source)
             const sourceCenter = { x: source.position.x + source.width/2, y: source.position.y + source.height/2 };
             tSide = getRelativeHandleSide(target.position, sourceCenter, { width: target.width, height: target.height });
          } else {
             // Fallback for strict flow mode
             if (!sSide) sSide = 'right';
             if (!tSide) tSide = 'left';
          }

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
              isCollapsed={edge.collapsed}
              transitionDuration={transitionDuration}
              enableTransition={!isDraggingNode}
              isExecuting={isSimulating && source.status === 'success'}
              color={edge.color}
              onSelect={onEdgeSelect}
              onDelete={onEdgeDelete}
              onToggleCollapse={onToggleCollapse}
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
