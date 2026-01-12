import React, { memo } from 'react';
import { ConnectionDraft, NodeData } from '../../features/graph/types';
import { Badge } from '../atoms/Badge';
import { NodeStatus } from '../molecules/NodeStatus';
import { NodeHeader } from '../molecules/NodeHeader';
import { NodeHandleList } from '../molecules/NodeHandleList';
import { useGraphState } from '../../features/graph/hooks/use-graph-state';
import { useNodeResize } from '../../hooks/useNodeResize';
import { NODE_WIDTH } from '../../shared/constants/layout';
import { BLOCK_REGISTRY } from '../../features/graph/config/blocks';

interface GraphNodeProps {
  node: NodeData;
  isSelected: boolean;
  isDragging: boolean;
  transitionDuration: number;
  hasIncomingConnection: boolean;
  connectionDraft: ConnectionDraft | null;
  onMouseDown: (e: React.MouseEvent, id: string) => void;
  onDoubleClick: (e: React.MouseEvent, node: NodeData) => void;
  onHandleMouseUp: (e: React.MouseEvent, nodeId: string, handleIndex: number, side: 'top'|'bottom'|'left'|'right') => void;
  onHandleMouseDown: (e: React.MouseEvent, nodeId: string, handleIndex: number, side: 'top'|'bottom'|'left'|'right') => void;
  onContextMenu: (e: React.MouseEvent, id: string) => void;
}

export const GraphNode = memo(({ 
  node, isSelected, isDragging, transitionDuration, connectionDraft, 
  onMouseDown, onDoubleClick, onHandleMouseUp, onHandleMouseDown, onContextMenu
}: GraphNodeProps) => {
  
  const { updateNodeData } = useGraphState();
  const nodeRef = useNodeResize(node.id, (id, data) => { updateNodeData(id, data); });

  const isConnecting = !!connectionDraft;
  const isError = node.badges?.error;
  const def = BLOCK_REGISTRY[node.type];
  const isMindMapNode = def?.mode === 'mindmap';

  const leftCount = node.handles?.left ?? node.inputs ?? 0;
  const rightCount = node.handles?.right ?? node.outputs ?? 0;
  const topCount = node.handles?.top ?? 0;
  const bottomCount = node.handles?.bottom ?? 0;

  let containerClasses = `absolute flex flex-col rounded-xl shadow-[0_4px_6px_-1px_rgba(0,0,0,0.1),0_2px_4px_-1px_rgba(0,0,0,0.06)] 
    animate-in fade-in zoom-in-95 duration-200 fill-mode-backwards
    transition-transform ease-[cubic-bezier(0.2,0.8,0.2,1)] group `;

  if (isError) containerClasses += " bg-red-50 dark:bg-red-900/20 border-2 border-red-500 dark:border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.3)]";
  else containerClasses += " bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700";

  if (isSelected) containerClasses += " ring-2 ring-blue-500 shadow-xl z-50";
  else if (isDragging) containerClasses += " z-50";
  else containerClasses += " z-10";

  return (
    <div
      ref={nodeRef} className={containerClasses}
      style={{
        transform: `translate(${node.position.x}px, ${node.position.y}px)`,
        width: `${NODE_WIDTH}px`, height: 'auto',
        cursor: isDragging ? 'grabbing' : 'grab',
        transitionDuration: isDragging ? '0ms' : `${transitionDuration}ms`
      }}
      onMouseDown={(e) => onMouseDown(e, node.id)}
      onDoubleClick={(e) => onDoubleClick(e, node)}
      onContextMenu={(e) => onContextMenu(e, node.id)}
    >
      {node.badges && (
        <>
          <Badge count={node.badges.count} />
          {node.badges.error && <Badge count={1} type="error" title={node.badges.errorMessage || "Error"} />}
        </>
      )}

      <NodeHeader label={node.label} type={node.type} />

      <div className="p-4 relative min-h-[60px]">
        <div className="space-y-2">
           <div className={`h-2 w-3/4 rounded ${isError ? 'bg-red-200 dark:bg-red-800/50' : 'bg-gray-100 dark:bg-gray-700'}`} />
           <div className={`h-2 w-1/2 rounded ${isError ? 'bg-red-200 dark:bg-red-800/50' : 'bg-gray-100 dark:bg-gray-700'}`} />
        </div>
      </div>

      <NodeStatus status={node.status} time={node.executionTime} />

      {node.status === 'running' && <div className="absolute inset-0 border-2 border-amber-400 rounded-xl animate-pulse pointer-events-none" />}

      <NodeHandleList nodeId={node.id} count={leftCount} side="left" nodeWidth={node.width} nodeHeight={node.height} isConnecting={isConnecting} connectionDraft={connectionDraft} isOmniDirectional={isMindMapNode} onHandleMouseUp={(e, nid, idx, s) => onHandleMouseUp(e, nid, idx, s)} onHandleMouseDown={(e, nid, idx, s) => onHandleMouseDown(e, nid, idx, s)} />
      <NodeHandleList nodeId={node.id} count={rightCount} side="right" nodeWidth={node.width} nodeHeight={node.height} isConnecting={isConnecting} connectionDraft={connectionDraft} isOmniDirectional={isMindMapNode} onHandleMouseUp={(e, nid, idx, s) => onHandleMouseUp(e, nid, idx, s)} onHandleMouseDown={(e, nid, idx, s) => onHandleMouseDown(e, nid, idx, s)} />
      <NodeHandleList nodeId={node.id} count={topCount} side="top" nodeWidth={node.width} nodeHeight={node.height} isConnecting={isConnecting} connectionDraft={connectionDraft} isOmniDirectional={isMindMapNode} onHandleMouseUp={(e, nid, idx, s) => onHandleMouseUp(e, nid, idx, s)} onHandleMouseDown={(e, nid, idx, s) => onHandleMouseDown(e, nid, idx, s)} />
      <NodeHandleList nodeId={node.id} count={bottomCount} side="bottom" nodeWidth={node.width} nodeHeight={node.height} isConnecting={isConnecting} connectionDraft={connectionDraft} isOmniDirectional={isMindMapNode} onHandleMouseUp={(e, nid, idx, s) => onHandleMouseUp(e, nid, idx, s)} onHandleMouseDown={(e, nid, idx, s) => onHandleMouseDown(e, nid, idx, s)} />
    </div>
  );
});
GraphNode.displayName = 'GraphNode';