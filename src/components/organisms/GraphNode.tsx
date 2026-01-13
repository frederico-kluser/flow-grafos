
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
import { MessageSquareText, CheckSquare } from 'lucide-react';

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
  // Pass skipHistory=true (3rd arg) to prevent auto-layout/resize from clearing Redo history
  const nodeRef = useNodeResize(node.id, (id, data) => { updateNodeData(id, data, true); });
  
  // Local hover state for description visibility
  const [isHovered, setIsHovered] = useState(false);

  const isConnecting = !!connectionDraft;
  const isError = node.badges?.error;
  const def = BLOCK_REGISTRY[node.type];
  const isMindMapNode = def?.mode === 'mindmap';
  
  const imageUrl = node.data?.imageUrl as string | undefined;
  const description = node.data?.description as string | undefined;
  const checklist = node.data?.checklist;
  
  // Get shape from data, default to standard
  const shapeClass = getShapeClass(node.data?.shape as string);

  const leftCount = node.handles?.left ?? node.inputs ?? 0;
  const rightCount = node.handles?.right ?? node.outputs ?? 0;
  const topCount = node.handles?.top ?? 0;
  const bottomCount = node.handles?.bottom ?? 0;

  // Checklist Calculations
  const totalItems = checklist?.length || 0;
  const completedItems = checklist?.filter(i => i.completed).length || 0;
  const progressPercent = totalItems > 0 ? (completedItems / totalItems) * 100 : 0;
  const remainingItems = checklist?.filter(i => !i.completed).slice(0, 2) || [];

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
      id={`node-${node.id}`}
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
      {description && isHovered && !isDragging && (
        <div 
          className={`absolute bottom-[calc(100%-6px)] left-1/2 -translate-x-1/2 
             w-[500px] max-w-[80vw] max-h-[400px] overflow-y-auto
             px-6 py-5 rounded-xl shadow-2xl backdrop-blur-md border border-white/10
             bg-[#0d1117]/95 
             transition-all duration-200 ease-out origin-bottom
             scrollbar-thin scrollbar-thumb-gray-700 scrollbar-track-transparent
             z-[200] select-text text-left cursor-auto animate-in zoom-in-95 fade-in slide-in-from-bottom-2`}
          onWheel={(e) => e.stopPropagation()} 
          onMouseDown={(e) => e.stopPropagation()} 
        >
           <div className="markdown-body">
             <ReactMarkdown remarkPlugins={[remarkGfm]}>{description}</ReactMarkdown>
           </div>
        </div>
      )}

      {/* Indicator icon if description exists but user is not hovering mainly to trigger popup */}
      {description && !isHovered && (
        <div 
          className="absolute -top-2 right-4 z-[55] 
                     bg-sky-500 text-white p-1 rounded-full 
                     shadow-sm border border-white dark:border-gray-800 
                     flex items-center justify-center animate-in zoom-in"
        >
          <MessageSquareText size={8} fill="currentColor" strokeWidth={3} />
        </div>
      )}

      {node.badges && (
        <>
          <Badge count={node.badges.count} />
          {node.badges.error && <Badge count={1} type="error" title={node.badges.errorMessage || "Error"} />}
        </>
      )}

      <NodeHeader label={node.label} type={node.type} customColor={node.color} parentShapeClass={shapeClass} />

      {/* Content Body - Replaced Skeleton with Useful Content */}
      <div className="px-4 py-3 flex flex-col gap-2 min-h-[40px] justify-center">
        {imageUrl && (
           <div className="w-full rounded-lg overflow-hidden border border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 mb-1">
             <img src={imageUrl} alt="Node attachment" className="w-full h-auto max-h-48 object-cover" draggable={false} />
           </div>
        )}
        
        {/* Checklist Widget - Priority View */}
        {totalItems > 0 && (
          <div className="mb-1 w-full">
             <div className="flex items-center justify-between text-[10px] text-gray-500 dark:text-gray-400 mb-1 font-semibold uppercase tracking-wide">
                 <span className="flex items-center gap-1"><CheckSquare size={10} /> Checklist</span>
                 <span>{completedItems}/{totalItems}</span>
             </div>
             {/* Progress Bar */}
             <div className="h-1.5 w-full bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden mb-2">
                 <div 
                    className="h-full bg-blue-500 transition-all duration-500 ease-out" 
                    style={{ width: `${progressPercent}%` }}
                 />
             </div>
             {/* Next Items Preview */}
             {remainingItems.length > 0 ? (
                 <div className="space-y-1">
                     {remainingItems.map(item => (
                         <div key={item.id} className="flex items-start gap-1.5 text-xs text-gray-600 dark:text-gray-300">
                             <div className="min-w-[10px] min-h-[10px] mt-0.5 border border-gray-300 dark:border-gray-600 rounded-sm" />
                             <span className="truncate">{item.text}</span>
                         </div>
                     ))}
                     {totalItems - completedItems > 2 && (
                         <div className="text-[9px] text-gray-400 pl-4">+{totalItems - completedItems - 2} more...</div>
                     )}
                 </div>
             ) : (
                <div className="text-xs text-green-600 dark:text-green-400 font-medium flex items-center gap-1">
                    <CheckSquare size={12} /> All completed!
                </div>
             )}
          </div>
        )}

        {/* Description Snippet (Only if no checklist or as secondary info) */}
        {!totalItems && description ? (
           <div className="text-xs text-gray-500 dark:text-gray-400 font-medium leading-relaxed line-clamp-3 select-none">
              {/* Show a preview of text, stripping complex markdown for the preview card */}
              {description.replace(/[#*_\[\]`]/g, '')}
           </div>
        ) : (
           !imageUrl && !totalItems && (
             <div className="h-4 flex items-center justify-center opacity-0 group-hover:opacity-40 transition-opacity">
                <span className="text-[10px] uppercase font-bold text-gray-400 select-none tracking-wider">Double click to edit</span>
             </div>
           )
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
