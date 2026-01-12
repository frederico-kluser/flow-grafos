import React, { memo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ConnectionDraft, NodeData } from '../../features/graph/types';
import { Badge } from '../atoms/Badge';
import { NodeStatus } from '../molecules/NodeStatus';
import { NodeHeader } from '../molecules/NodeHeader';
import { NodeHandleList } from '../molecules/NodeHandleList';
import { useGraphState } from '../../features/graph/hooks/use-graph-state';
import { useNodeResize } from '../../hooks/useNodeResize';
import { NODE_WIDTH } from '../../shared/constants/layout';
import { BLOCK_REGISTRY } from '../../features/graph/config/blocks';
import { getShapeClass } from '../../features/graph/config/shapes';
import { MessageSquareText } from 'lucide-react';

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
  
  // Local hover state for description visibility
  const [isHovered, setIsHovered] = useState(false);

  const isConnecting = !!connectionDraft;
  const isError = node.badges?.error;
  const def = BLOCK_REGISTRY[node.type];
  const isMindMapNode = def?.mode === 'mindmap';
  
  const imageUrl = node.data?.imageUrl as string | undefined;
  const description = node.data?.description as string | undefined;
  // Get shape from data, default to standard
  const shapeClass = getShapeClass(node.data?.shape as string);

  const leftCount = node.handles?.left ?? node.inputs ?? 0;
  const rightCount = node.handles?.right ?? node.outputs ?? 0;
  const topCount = node.handles?.top ?? 0;
  const bottomCount = node.handles?.bottom ?? 0;

  let containerClasses = `absolute flex flex-col shadow-[0_4px_6px_-1px_rgba(0,0,0,0.1),0_2px_4px_-1px_rgba(0,0,0,0.06)] 
    animate-in fade-in zoom-in-95 duration-200 fill-mode-backwards
    transition-transform ease-[cubic-bezier(0.2,0.8,0.2,1)] group ${shapeClass} `;

  if (isError) containerClasses += " bg-red-50 dark:bg-red-900/20 border-2 border-red-500 dark:border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.3)]";
  else containerClasses += " bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700";

  // Visual selection style (Ring/Shadow)
  if (isSelected) containerClasses += " ring-2 ring-blue-500 shadow-xl";

  // Z-Index Priority Logic
  if (isDragging) containerClasses += " z-[100]";
  else if (isHovered) containerClasses += " z-[90]"; 
  else if (isSelected) containerClasses += " z-50";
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
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Floating Description Toast with GitHub-like Markdown */}
      {description && (
        <div 
          className={`absolute bottom-[calc(100%-6px)] left-1/2 -translate-x-1/2 
             w-[600px] max-w-[90vw] max-h-[600px] overflow-y-auto
             px-6 py-5 rounded-xl shadow-2xl backdrop-blur-md border border-white/10
             bg-[#0d1117]/95 
             transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] origin-bottom
             scrollbar-thin scrollbar-thumb-gray-700 scrollbar-track-transparent
             ${isHovered 
               ? 'opacity-100 scale-100 translate-y-0 visible delay-100' 
               : 'opacity-0 scale-90 translate-y-4 invisible pointer-events-none duration-200'
             }
             z-[200] select-text text-left cursor-auto`}
          onWheel={(e) => e.stopPropagation()} 
          onMouseDown={(e) => e.stopPropagation()} 
        >
           <div className="markdown-body">
             <ReactMarkdown remarkPlugins={[remarkGfm]}>{description}</ReactMarkdown>
           </div>
        </div>
      )}

      {/* Description Indicator */}
      {description && (
        <div 
          className="absolute -top-2.5 right-6 z-[55] 
                     bg-sky-500 text-white p-1.5 rounded-full 
                     shadow-sm border-2 border-white dark:border-gray-800 
                     flex items-center justify-center 
                     animate-in zoom-in duration-200"
          title="Has comments"
        >
          <MessageSquareText size={10} fill="currentColor" strokeWidth={3} />
        </div>
      )}

      {node.badges && (
        <>
          <Badge count={node.badges.count} />
          {node.badges.error && <Badge count={1} type="error" title={node.badges.errorMessage || "Error"} />}
        </>
      )}

      {/* Header inherits rounded style via parent overflow or explicit logic if needed. 
          For most shapes, overflow-visible handles are needed, so we don't clip.
          We might need to adjust header radius manually for complex shapes, but border-radius inheritance usually works on first child if parent has bg.
      */}
      <NodeHeader label={node.label} type={node.type} customColor={node.color} parentShapeClass={shapeClass} />

      <div className="p-4 relative min-h-[60px] flex flex-col gap-2">
        {imageUrl ? (
           <div className="w-full rounded-lg overflow-hidden border border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
             <img src={imageUrl} alt="Node attachment" className="w-full h-auto max-h-48 object-cover" draggable={false} />
           </div>
        ) : (
          <div className="space-y-2">
             <div className={`h-2 w-3/4 rounded ${isError ? 'bg-red-200 dark:bg-red-800/50' : 'bg-gray-100 dark:bg-gray-700'}`} />
             <div className={`h-2 w-1/2 rounded ${isError ? 'bg-red-200 dark:bg-red-800/50' : 'bg-gray-100 dark:bg-gray-700'}`} />
          </div>
        )}
      </div>

      <NodeStatus status={node.status} time={node.executionTime} />

      {node.status === 'running' && <div className={`absolute inset-0 border-2 border-amber-400 animate-pulse pointer-events-none ${shapeClass}`} />}

      <NodeHandleList nodeId={node.id} count={leftCount} side="left" nodeWidth={node.width} nodeHeight={node.height} isConnecting={isConnecting} connectionDraft={connectionDraft} isOmniDirectional={isMindMapNode} onHandleMouseUp={(e, nid, idx, s) => onHandleMouseUp(e, nid, idx, s)} onHandleMouseDown={(e, nid, idx, s) => onHandleMouseDown(e, nid, idx, s)} />
      <NodeHandleList nodeId={node.id} count={rightCount} side="right" nodeWidth={node.width} nodeHeight={node.height} isConnecting={isConnecting} connectionDraft={connectionDraft} isOmniDirectional={isMindMapNode} onHandleMouseUp={(e, nid, idx, s) => onHandleMouseUp(e, nid, idx, s)} onHandleMouseDown={(e, nid, idx, s) => onHandleMouseDown(e, nid, idx, s)} />
      <NodeHandleList nodeId={node.id} count={topCount} side="top" nodeWidth={node.width} nodeHeight={node.height} isConnecting={isConnecting} connectionDraft={connectionDraft} isOmniDirectional={isMindMapNode} onHandleMouseUp={(e, nid, idx, s) => onHandleMouseUp(e, nid, idx, s)} onHandleMouseDown={(e, nid, idx, s) => onHandleMouseDown(e, nid, idx, s)} />
      <NodeHandleList nodeId={node.id} count={bottomCount} side="bottom" nodeWidth={node.width} nodeHeight={node.height} isConnecting={isConnecting} connectionDraft={connectionDraft} isOmniDirectional={isMindMapNode} onHandleMouseUp={(e, nid, idx, s) => onHandleMouseUp(e, nid, idx, s)} onHandleMouseDown={(e, nid, idx, s) => onHandleMouseDown(e, nid, idx, s)} />
    </div>
  );
});
GraphNode.displayName = 'GraphNode';