import React, { memo } from 'react';

interface HandleProps {
  side: 'top' | 'bottom' | 'left' | 'right';
  nodeId: string;
  index: number;
  isConnecting: boolean;
  isValidTarget: boolean;
  isConnectionStart: boolean;
  onClick?: (e: React.MouseEvent, nodeId: string, index: number, side: 'top' | 'bottom' | 'left' | 'right') => void;
}

/**
 * A circular handle component used for connecting nodes.
 */
export const Handle = memo(({ side, nodeId, index, isConnecting, isValidTarget, isConnectionStart, onClick }: HandleProps) => {
  
  // CSS Logic to "glue" the handle to the border of the parent container
  // The parent container is positioned at the exact edge coordinate.
  // We use translate to center the handle visually on that point.
  let positionClass = '';
  
  switch(side) {
    case 'left': 
        positionClass = 'left-0 -translate-x-1/2 top-1/2 -translate-y-1/2'; 
        break;
    case 'right': 
        positionClass = 'right-0 translate-x-1/2 top-1/2 -translate-y-1/2'; 
        break;
    case 'top': 
        positionClass = 'top-0 -translate-y-1/2 left-1/2 -translate-x-1/2'; 
        break;
    case 'bottom': 
        positionClass = 'bottom-0 translate-y-1/2 left-1/2 -translate-x-1/2'; 
        break;
  }

  // Base styles
  let styles = "w-4 h-4 bg-white dark:bg-gray-800 border-2 border-gray-400 dark:border-gray-500 transition-all duration-300";
  
  // Interaction styles
  if (isConnectionStart) {
    styles = "w-6 h-6 bg-blue-500 border-blue-600 shadow-[0_0_15px_rgba(59,130,246,0.6)]";
  } else if (isValidTarget && isConnecting) {
    styles = "w-5 h-5 bg-green-100 dark:bg-green-900 border-green-500 animate-pulse shadow-[0_0_12px_rgba(34,197,94,0.6)]";
  } else if (isConnecting && !isValidTarget) {
    styles += " opacity-30 scale-75";
  } else {
    // Hover effect
    styles += " group-hover/handle:border-blue-500 dark:group-hover/handle:border-blue-400 group-hover/handle:bg-blue-50 dark:group-hover/handle:bg-gray-700 group-hover/handle:scale-125";
  }

  return (
    <div
      // Hit area (w-10 h-10) bigger than visual
      className={`absolute ${positionClass} w-10 h-10 flex items-center justify-center cursor-crosshair group/handle z-50`}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => onClick && onClick(e, nodeId, index, side)}
    >
      <div className={`${styles} rounded-full box-border`} />
    </div>
  );
});

Handle.displayName = 'Handle';