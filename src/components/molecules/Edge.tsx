import React, { memo, useMemo } from 'react';
import { Position } from '../../shared/types/common';
import { EditorMode } from '../../features/graph/types';
import { getMindMapPath } from '../../features/graph/utils/bezier';

interface EdgeProps {
  id?: string;
  source: Position;
  target: Position;
  sourceSide?: 'top'|'bottom'|'left'|'right';
  targetSide?: 'top'|'bottom'|'left'|'right';
  mode?: EditorMode;
  isSelected?: boolean;
  isDraft?: boolean;
  enableTransition?: boolean;
  transitionDuration?: number;
  isExecuting?: boolean;
  color?: string;
  onSelect?: (e: React.MouseEvent, id: string) => void;
  onDelete?: (id: string) => void;
}

export const Edge = memo(({ 
  id, source, target, sourceSide = 'right', targetSide = 'left', mode = 'mindmap',
  isSelected, isDraft = false, enableTransition = true, transitionDuration = 500,
  isExecuting = false, color, onSelect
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
      
      {/* Delete Button (Visible on Select) - Optional enhancement, kept minimal */}
    </g>
  );
});
Edge.displayName = 'Edge';