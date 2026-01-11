import React, { memo } from 'react';
import { Position } from '../../types';
import { getBezierPath } from '../../utils/getBezierPath';
import { Trash2 } from 'lucide-react';

interface EdgeProps {
  id?: string;
  source: Position;
  target: Position;
  isSelected?: boolean;
  isDraft?: boolean;
  enableTransition?: boolean;
  transitionDuration?: number;
  isExecuting?: boolean; // New prop for animation
  onSelect?: (e: React.MouseEvent, id: string) => void;
  onDelete?: (id: string) => void;
}

/**
 * Renders a SVG path connection.
 * Includes 'animateMotion' for data flow visualization when 'isExecuting' is true.
 *
 * @param {EdgeProps} props - Component props.
 * @returns {JSX.Element} The SVG group.
 */
export const Edge = memo(({ 
  id, 
  source, 
  target, 
  isSelected, 
  isDraft = false, 
  enableTransition = true, 
  transitionDuration = 500,
  isExecuting = false,
  onSelect, 
  onDelete 
}: EdgeProps) => {
  const [path, center] = getBezierPath(source, target);

  const pathStyle: React.CSSProperties = {
    transitionProperty: enableTransition ? 'd, stroke, stroke-width' : 'none',
    transitionDuration: enableTransition ? `${transitionDuration}ms` : '0ms',
    transitionTimingFunction: 'cubic-bezier(0.2,0.8,0.2,1)',
  };

  if (isDraft) {
    return (
      <path
        d={path}
        fill="none"
        strokeWidth="3"
        strokeDasharray="5,5"
        className="animate-pulse pointer-events-none stroke-blue-500"
      />
    );
  }

  // Generate unique ID for the path to reference in animateMotion
  const pathId = `edge-path-${id}`;

  return (
    <g className="group pointer-events-auto animate-in fade-in duration-500">
      {/* Invisible wider stroke for interaction */}
      <path
        d={path}
        fill="none"
        stroke="transparent"
        strokeWidth="20"
        className="cursor-pointer"
        style={pathStyle}
        onClick={(e) => id && onSelect && onSelect(e, id)}
      />
      
      {/* Main visual stroke */}
      <path
        id={pathId}
        d={path}
        fill="none"
        strokeWidth={isSelected ? "3" : "2"}
        style={pathStyle}
        className={`pointer-events-none transition-colors ${
          isSelected 
            ? 'stroke-blue-500' 
            : isExecuting 
              ? 'stroke-green-500' 
              : 'stroke-slate-400 dark:stroke-slate-600 group-hover:stroke-blue-400 dark:group-hover:stroke-blue-400'
        }`}
      />

      {/* Particle Flow Animation */}
      {isExecuting && (
        <>
          <circle r="4" fill="#22C55E">
            <animateMotion
              dur="1.5s"
              repeatCount="indefinite"
              rotate="auto"
              calcMode="spline"
              keySplines="0.4 0 0.2 1"
            >
              <mpath href={`#${pathId}`} />
            </animateMotion>
          </circle>
          <circle r="4" fill="#22C55E">
             <animateMotion
              dur="1.5s"
              begin="0.75s"
              repeatCount="indefinite"
              rotate="auto"
              calcMode="spline"
              keySplines="0.4 0 0.2 1"
            >
              <mpath href={`#${pathId}`} />
            </animateMotion>
          </circle>
        </>
      )}

      {/* Delete Button */}
      {isSelected && id && onDelete && (
        <foreignObject
          x={center.x - 16}
          y={center.y - 16}
          width={32}
          height={32}
          className="overflow-visible"
        >
          <div className="flex items-center justify-center w-8 h-8">
            <button
              className="w-8 h-8 bg-white dark:bg-gray-700 text-red-500 dark:text-red-400 rounded-full shadow-md border border-gray-200 dark:border-gray-600 flex items-center justify-center hover:bg-red-50 dark:hover:bg-red-900/30 transition-all scale-0 animate-in zoom-in duration-200"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(id);
              }}
            >
              <Trash2 size={14} />
            </button>
          </div>
        </foreignObject>
      )}
    </g>
  );
});

Edge.displayName = 'Edge';