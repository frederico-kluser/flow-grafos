import React, { memo } from 'react';
import { Edge } from '../../../components/molecules/Edge';
import { EdgeData, NodeData, EditorMode, ConnectionDraft, Position, ViewportTransform } from '../../../types';
import { getHandlePosition } from '../../../utils/calculations/getHandlePosition';
import { BLOCK_REGISTRY } from '../../../config/blocks';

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

/**
 * Camada SVG responsável por desenhar todas as conexões (Arestas) e o Draft de conexão.
 * Separada para evitar re-renderizações desnecessárias da camada de HTML (Nós).
 */
export const GraphCanvasLayer = memo(({
  nodes,
  edges,
  transform,
  mode,
  selectedEdgeId,
  connectionDraft,
  transitionDuration,
  isSimulating,
  isDraggingNode,
  onEdgeSelect,
  onEdgeDelete
}: GraphCanvasLayerProps) => {

  // Helper para resolver posição exata do handle
  const resolveHandlePos = (node: NodeData, side: any, index: number) => {
    const def = BLOCK_REGISTRY[node.type];
    let count = 0;
    
    // Lógica de fallback robusta para contagem de handles
    if (side === 'left') count = node.handles?.left ?? node.inputs ?? def?.connectors.left ?? 0;
    else if (side === 'right') count = node.handles?.right ?? node.outputs ?? def?.connectors.right ?? 0;
    else if (side === 'top') count = node.handles?.top ?? def?.connectors.top ?? 0;
    else if (side === 'bottom') count = node.handles?.bottom ?? def?.connectors.bottom ?? 0;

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

          // Determinação defensiva dos lados
          let sSide: any = edge.sourceHandleSide;
          let tSide: any = edge.targetHandleSide;

          if (!sSide) sSide = isOmni ? 'right' : 'right';
          if (!tSide) tSide = isOmni ? 'left' : 'left';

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
              onSelect={onEdgeSelect}
              onDelete={onEdgeDelete}
            />
          );
        })}
        
        {connectionDraft && (() => {
          const anchorNode = nodes.find((n) => n.id === connectionDraft.sourceNodeId);
          if (!anchorNode) return null;
          
          const anchorPos = resolveHandlePos(
            anchorNode, 
            connectionDraft.sourceSide, 
            connectionDraft.sourceHandleIndex
          );
          
          return (
            <Edge
              source={anchorPos}
              target={connectionDraft.currentPosition}
              sourceSide={connectionDraft.sourceSide}
              // Lado alvo dinâmico para visualização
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