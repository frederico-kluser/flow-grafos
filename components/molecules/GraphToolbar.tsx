import React, { useRef } from 'react';
import { MousePointer2, Upload, Download } from 'lucide-react';

interface GraphToolbarProps {
  onUpload: (file: File) => void;
  onDownload: () => void;
}

/**
 * Top toolbar component containing usage hints and File I/O controls.
 */
export const GraphToolbar: React.FC<GraphToolbarProps> = ({ onUpload, onDownload }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUpload(file);
    }
    // Reset input so same file can be selected again
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="absolute top-6 left-6 right-6 flex justify-between pointer-events-none z-50">
      {/* Instructions Pill */}
      <div 
         className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm px-4 py-2 rounded-full border border-gray-200 dark:border-gray-700 shadow-sm text-sm text-gray-600 dark:text-gray-300 flex items-center gap-2 pointer-events-auto"
         onMouseDown={(e) => e.stopPropagation()}
      >
        <MousePointer2 size={16} />
        <span className="hidden sm:inline">Double-click to edit • Right-click to add • Del to delete</span>
      </div>

      {/* Action Buttons */}
      <div 
        className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm p-1 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm flex items-center gap-1 pointer-events-auto"
        onMouseDown={(e) => e.stopPropagation()}
      >
         <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
          accept=".json"
        />
         <button 
           onClick={() => fileInputRef.current?.click()}
           className="px-3 py-1.5 flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
           title="Upload JSON"
         >
           <Upload size={14} />
           Load
         </button>
         <div className="w-px h-4 bg-gray-300 dark:bg-gray-600 mx-1" />
         <button 
           onClick={onDownload}
           className="px-3 py-1.5 flex items-center gap-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded transition-colors shadow-sm"
           title="Download JSON"
         >
           <Download size={14} />
           Save
         </button>
      </div>
    </div>
  );
};