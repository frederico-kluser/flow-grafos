import React, { memo, useMemo } from 'react';
import { Position } from '../../shared/types/common';
import { EditorMode } from '../../features/graph/types';
import { getPCBPath } from '../../features/graph/utils/pcb-path';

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
  color?: string; // New Prop
  onSelect?: (e: React.MouseEvent, id: string) => void;
  // onDelete removed here, handled by external menu
}

export const Edge = memo(({ 
  id, source, target, sourceSide = 'right', targetSide = 'left', mode = 'flow',
  isSelected, isDraft = false, enableTransition = true, transitionDuration = 500,
  isExecuting = false, color, onSelect
}: EdgeProps) => {
  
  // Use PCB Path Algorithm for technical look
  const [path] = useMemo(() => {
    return getPCBPath(source, target, sourceSide, targetSide, 12);
  }, [source, target, sourceSide, targetSide]);

  const pathStyle: React.CSSProperties = {
    transitionProperty: enableTransition ? 'd' : 'none',
    transitionDuration: enableTransition ? `${transitionDuration}ms` : '0ms',
    transitionTimingFunction: 'ease-out',
  };

  // --- PCB STYLING CONSTANTS ---
  const defaultCopper = '#d97706'; // amber-600
  const activeColor = color || defaultCopper;
  
  // Selection glow
  const strokeColor = isDraft ? '#3b82f6' : isSelected ? '#3b82f6' : activeColor;
  const traceWidth = isSelected ? 4 : 2.5;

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
      
      {/* 2. "Teardrop" Pads (Start and End) */}
      <circle cx={source.x} cy={source.y} r={traceWidth * 1.5} fill={strokeColor} style={{ transition: 'fill 300ms' }} />
      <circle cx={target.x} cy={target.y} r={traceWidth * 1.5} fill={strokeColor} style={{ transition: 'fill 300ms' }} />

      {/* 3. The Copper Trace */}
      <path
        id={pathId}
        d={path}
        fill="none"
        stroke={strokeColor}
        strokeWidth={traceWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={pathStyle}
        className={`pointer-events-none transition-all duration-300 shadow-sm ${
           isExecuting ? 'stroke-green-400' : ''
        }`}
      />

      {/* 4. Electron Flow Animation (Signal Packet) */}
      {isExecuting && (
        <circle r="3" fill="#ffffff">
          <animateMotion dur="1s" repeatCount="indefinite" rotate="auto" calcMode="linear" keyPoints="0;1" keyTimes="0;1">
            <mpath href={`#${pathId}`} />
          </animateMotion>
        </circle>
      )}
    </g>
  );
});
Edge.displayName = 'Edge';