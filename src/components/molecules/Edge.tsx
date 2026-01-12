import React, { memo, useMemo } from 'react';
import { Position } from '../../shared/types/common';
import { EditorMode } from '../../features/graph/types';
import { getMindMapPath } from '../../features/graph/utils/bezier';
import { Plus, Minus } from 'lucide-react';

interface EdgeProps {
  id?: string;
  source: Position;
  target: Position;
  sourceSide?: 'top'|'bottom'|'left'|'right';
  targetSide?: 'top'|'bottom'|'left'|'right';
  mode?: EditorMode;
  isSelected?: boolean;
  isDraft?: boolean;
  isCollapsed?: boolean; // New Prop
  enableTransition?: boolean;
  transitionDuration?: number;
  isExecuting?: boolean;
  color?: string;
  onSelect?: (e: React.MouseEvent, id: string) => void;
  onToggleCollapse?: (id: string) => void; // New Handler
  onDelete?: (id: string) => void;
}

export const Edge = memo(({ 
  id, source, target, sourceSide = 'right', targetSide = 'left', mode = 'mindmap',
  isSelected, isDraft = false, isCollapsed = false, enableTransition = true, transitionDuration = 500,
  isExecuting = false, color, onSelect, onToggleCollapse
}: EdgeProps) => {
  
  // Use Smooth Bezier Path for Mind Maps
  const [path, center] = useMemo(() => {
    return getMindMapPath(source, target, sourceSide, targetSide);
  }, [source, target, sourceSide, targetSide]);

  const pathStyle: React.CSSProperties = {
    transitionProperty: enableTransition ? 'd' : 'none',
    transitionDuration: enableTransition ? `${transitionDuration}ms` : '0ms',
    transitionTimingFunction: 'ease-out',
  };

  const defaultColor = '#94a3b8'; // slate-400 (visible on both dark/light)
  const activeColor = color || defaultColor;
  
  // Selection glow
  const strokeColor = isDraft ? '#3b82f6' : isSelected ? '#3b82f6' : activeColor;
  const strokeWidth = isSelected ? 3 : 2;

  if (isDraft) {
    return (
      <path d={path} fill="none" strokeWidth="2" strokeDasharray="5,5" className="animate-pulse pointer-events-none stroke-blue-500" />
    );
  }

  const pathId = `edge-path-${id}`;

  return (
    <g className="group pointer-events-auto animate-in fade-in duration-500">
      
      {/* 1. Invisible Interaction Hitbox (Wider) */}
      <path d={path} fill="none" stroke="transparent" strokeWidth="20" className="cursor-pointer" style={pathStyle} onClick={(e) => id && onSelect && onSelect(e, id)} />
      
      {/* 2. Visual Line */}
      {isCollapsed ? (
         // If collapsed, we mask the path so it looks like a "stub" ending at the button
         // A simple way is to use a mask, but simpler is to rely on the button covering the gap
         // or just draw the full line because the target node is hidden anyway.
         // Drawing full line to hidden node looks weird. 
         // Let's render a partial path if we wanted to be perfect, but `path` is calculated to `target`.
         // Since `target` position is passed even if hidden (calculated in parent), the line goes to the invisible node.
         // We can fade out the line after the center? 
         // For MVP, drawing the full line is acceptable as it implies "content exists here".
         <path
            id={pathId}
            d={path}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={isCollapsed ? "5, 5" : "none"} // Dashed line for collapsed state to indicate hidden potential
            style={{...pathStyle, opacity: 0.5}}
            className="pointer-events-none transition-all duration-300"
         />
      ) : (
         <path
            id={pathId}
            d={path}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={pathStyle}
            className={`pointer-events-none transition-all duration-300 ${
            isExecuting ? 'stroke-green-400' : ''
            }`}
        />
      )}

      {/* 3. Collapse/Expand Toggle Button (Center of Line) */}
      {!isDraft && id && onToggleCollapse && (
         <foreignObject
            x={center.x - 10}
            y={center.y - 10}
            width={20}
            height={20}
            className="overflow-visible"
         >
            <button
               className={`w-5 h-5 rounded-full flex items-center justify-center border shadow-sm transition-all hover:scale-125
                 ${isCollapsed 
                    ? 'bg-blue-500 border-blue-600 text-white' 
                    : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-400 group-hover:border-blue-400'
                 }
               `}
               onClick={(e) => {
                  e.stopPropagation();
                  onToggleCollapse(id);
               }}
               title={isCollapsed ? "Expand Branch" : "Collapse Branch"}
            >
               {isCollapsed ? <Plus size={12} strokeWidth={3} /> : <Minus size={12} strokeWidth={3} />}
            </button>
         </foreignObject>
      )}
    </g>
  );
});
Edge.displayName = 'Edge';