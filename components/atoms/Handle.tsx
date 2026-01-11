import React, { memo } from 'react';

interface HandleProps {
  type: 'input' | 'output';
  nodeId: string;
  index: number;
  isConnecting: boolean;
  isValidTarget: boolean;
  isConnectionStart: boolean;
  onClick?: (e: React.MouseEvent, nodeId: string, index: number, type: 'source' | 'target') => void;
}

/**
 * A circular handle component used for connecting nodes.
 *
 * @param {HandleProps} props - The component props.
 * @returns {JSX.Element} The rendered handle.
 */
export const Handle = memo(({ type, nodeId, index, isConnecting, isValidTarget, isConnectionStart, onClick }: HandleProps) => {
  // Logic: Center the handle exactly on the border.
  const positionClass = type === 'input' 
    ? 'left-0 -translate-x-1/2' 
    : 'right-0 translate-x-1/2';

  // INCREASED SIZES
  // Base styles: w-5 h-5 (20px) instead of w-3 h-3
  let styles = "w-5 h-5 bg-white dark:bg-gray-800 border-2 border-gray-400 dark:border-gray-500 transition-all duration-300";
  
  // Interaction styles
  if (isConnectionStart) {
    // Active start handle: w-7 h-7 (28px)
    styles = "w-7 h-7 bg-blue-500 border-blue-600 shadow-[0_0_15px_rgba(59,130,246,0.6)]";
  } else if (isValidTarget && isConnecting) {
    // Valid target: w-6 h-6 (24px)
    styles = "w-6 h-6 bg-green-100 dark:bg-green-900 border-green-500 animate-pulse shadow-[0_0_12px_rgba(34,197,94,0.6)]";
  } else if (isConnecting && !isValidTarget) {
    styles += " opacity-30 scale-75";
  } else {
    // Default Hover: grow slightly
    styles += " group-hover/handle:border-blue-500 dark:group-hover/handle:border-blue-400 group-hover/handle:bg-blue-50 dark:group-hover/handle:bg-gray-700 group-hover/handle:scale-125";
  }

  return (
    <div
      // Increased hit area (w-12 h-12) to make it easier to click
      className={`absolute ${positionClass} top-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center cursor-crosshair group/handle z-50`}
      onMouseDown={(e) => e.stopPropagation()} // Stop propagation to prevent node drag or body-connection logic
      onClick={(e) => onClick && onClick(e, nodeId, index, type === 'input' ? 'target' : 'source')}
    >
      <div className={`${styles} rounded-full box-border`} />
    </div>
  );
});

Handle.displayName = 'Handle';