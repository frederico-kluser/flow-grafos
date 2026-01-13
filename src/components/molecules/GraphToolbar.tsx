import React from 'react';
import { Keyboard } from 'lucide-react';

interface GraphToolbarProps {}

/**
 * Top toolbar component containing usage hints.
 */
export const GraphToolbar: React.FC<GraphToolbarProps> = () => {
  return (
    <div className="absolute top-6 left-1/2 -translate-x-1/2 flex justify-center pointer-events-none z-50">
      {/* Instructions Pill */}
      <div 
         className="bg-surface/90 backdrop-blur-sm px-4 py-2 rounded-full border border-border shadow-sm text-xs font-medium text-secondary flex items-center gap-3 pointer-events-auto"
         onMouseDown={(e) => e.stopPropagation()}
      >
        <Keyboard size={14} className="text-accent" />
        <span className="hidden sm:inline">
            <span className="font-bold text-primary">TAB</span> Add Child 
            <span className="mx-2 opacity-30">|</span>
            <span className="font-bold text-primary">ENTER</span> Add Sibling
            <span className="mx-2 opacity-30">|</span>
            <span className="font-bold text-primary">DEL</span> Delete
        </span>
        <span className="sm:hidden">Tap node + Tab/Enter to create</span>
      </div>
    </div>
  );
};