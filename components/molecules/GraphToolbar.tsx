import React from 'react';
import { MousePointer2 } from 'lucide-react';

interface GraphToolbarProps {
  // Props removed as they are no longer used here
}

/**
 * Top toolbar component containing usage hints.
 * Previously contained File I/O, which is now in the Settings Panel.
 */
export const GraphToolbar: React.FC<GraphToolbarProps> = () => {
  return (
    <div className="absolute top-6 left-6 right-6 flex justify-center pointer-events-none z-50">
      {/* Instructions Pill */}
      <div 
         className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm px-4 py-2 rounded-full border border-gray-200 dark:border-gray-700 shadow-sm text-sm text-gray-600 dark:text-gray-300 flex items-center gap-2 pointer-events-auto"
         onMouseDown={(e) => e.stopPropagation()}
      >
        <MousePointer2 size={16} />
        <span className="hidden sm:inline">Double-click to edit • Right-click to add • Del to delete</span>
      </div>
    </div>
  );
};