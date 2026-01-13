import React, { memo } from 'react';

interface HandleProps {
  side: 'top' | 'bottom' | 'left' | 'right';
  nodeId: string;
  index: number;
  isConnecting: boolean;
  isValidTarget: boolean;
  isConnectionStart: boolean;
  onMouseDown?: (e: React.MouseEvent, nodeId: string, index: number, side: 'top' | 'bottom' | 'left' | 'right') => void;
  onMouseUp?: (e: React.MouseEvent, nodeId: string, index: number, side: 'top' | 'bottom' | 'left' | 'right') => void;
}

export const Handle = memo(({ side, nodeId, index, isConnecting, isValidTarget, isConnectionStart, onMouseDown, onMouseUp }: HandleProps) => {
  let positionClass = '';
  
  switch(side) {
    case 'left': positionClass = 'left-0 -translate-x-1/2 top-1/2 -translate-y-1/2'; break;
    case 'right': positionClass = 'right-0 translate-x-1/2 top-1/2 -translate-y-1/2'; break;
    case 'top': positionClass = 'top-0 -translate-y-1/2 left-1/2 -translate-x-1/2'; break;
    case 'bottom': positionClass = 'bottom-0 translate-y-1/2 left-1/2 -translate-x-1/2'; break;
  }

  // Base: Border Gray-400 (Light) / Dracula Comment #6272a4 (Dark)
  let styles = "w-4 h-4 bg-white dark:bg-[#282a36] border-2 border-gray-400 dark:border-[#6272a4] transition-all duration-300";
  
  if (isConnectionStart) {
    // Dracula Purple Glow
    styles = "w-6 h-6 bg-[#bd93f9] border-[#bd93f9] shadow-[0_0_15px_rgba(189,147,249,0.6)]";
  } else if (isValidTarget && isConnecting) {
    // Dracula Green Pulse
    styles = "w-5 h-5 bg-[#50fa7b]/20 border-[#50fa7b] animate-pulse shadow-[0_0_12px_rgba(80,250,123,0.6)]";
  } else if (isConnecting && !isValidTarget) {
    styles += " opacity-30 scale-75";
  } else {
    // Hover: Dracula Pink
    styles += " group-hover/handle:border-[#ff79c6] group-hover/handle:bg-[#ff79c6]/20 group-hover/handle:scale-125";
  }

  return (
    <div
      className={`absolute ${positionClass} w-10 h-10 flex items-center justify-center cursor-crosshair group/handle z-50`}
      onMouseDown={(e) => {
          e.stopPropagation();
          if (onMouseDown) onMouseDown(e, nodeId, index, side);
      }}
      onMouseUp={(e) => {
          e.stopPropagation(); // Vital: Prevents canvas MouseUp from cancelling the draft
          if (onMouseUp) onMouseUp(e, nodeId, index, side);
      }}
      onClick={(e) => e.stopPropagation()} // Prevent bubble
    >
      <div className={`${styles} rounded-full box-border`} />
    </div>
  );
});

Handle.displayName = 'Handle';