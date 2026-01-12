import React from 'react';
import { Position, EditorMode } from '../../features/graph/types';
import { AVAILABLE_BLOCKS, getThemeStyles } from '../../features/graph/config/blocks';
import { Trash2, Pencil, Palette, PlusCircle } from 'lucide-react';
import { COLOR_PALETTE } from '../../shared/utils/color';

interface ContextMenuProps {
  position: Position;
  mode: EditorMode;
  onClose: () => void;
  onAddNode: (type: string, label: string) => void;
  type?: 'canvas' | 'node';
  onDeleteNode?: () => void;
  onEditNode?: () => void;
  onColorChange?: (color: string) => void;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({ 
  position, onClose, onAddNode, type = 'canvas', onDeleteNode, onEditNode, onColorChange
}) => {
  
  // In Mind Map mode, usually nodes are added by dragging.
  // However, we allow adding a "Floating Topic" via canvas right-click if needed.
  const topicBlock = AVAILABLE_BLOCKS[0]; 
  const quickPalette = COLOR_PALETTE.slice(0, 10);

  return (
    <div
      className="fixed z-50 bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 py-1 w-64 animate-in fade-in zoom-in-95 duration-100 flex flex-col"
      style={{ left: position.x, top: position.y }}
      onMouseDown={(e) => e.stopPropagation()} 
    >
      {type === 'canvas' ? (
        <button 
            className="w-full text-left px-3 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-3 transition-colors"
            onClick={() => { onAddNode(topicBlock.type, 'Floating Topic'); onClose(); }}
        >
            <div className="p-1.5 rounded-md bg-indigo-500 text-white">
                <PlusCircle size={14} />
            </div>
            <span className="font-medium">Add Floating Topic</span>
        </button>
      ) : (
        <>
           {/* Color Picker Section */}
           <div className="px-3 py-2 border-b border-gray-100 dark:border-gray-700">
              <div className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                <Palette size={10} /> Color
              </div>
              <div className="flex flex-wrap gap-2">
                 {quickPalette.map(c => (
                   <button
                     key={c}
                     className="w-5 h-5 rounded-full border border-black/10 hover:scale-110 hover:border-white transition-all shadow-sm"
                     style={{ backgroundColor: c }}
                     onClick={() => { if(onColorChange) onColorChange(c); onClose(); }}
                   />
                 ))}
                 <button 
                   className="w-5 h-5 rounded-full border border-dashed border-gray-400 dark:border-gray-500 flex items-center justify-center text-[10px] text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"
                   title="More in Edit"
                   onClick={() => { if(onEditNode) onEditNode(); onClose(); }}
                 >
                   +
                 </button>
              </div>
           </div>

          <div className="py-1">
            <button className="w-full text-left px-3 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 transition-colors"
              onClick={() => { if (onEditNode) onEditNode(); onClose(); }}
            >
              <Pencil size={16} className="text-blue-500" /><span>Edit Topic</span>
            </button>
            <button className="w-full text-left px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2 transition-colors"
              onClick={() => { if (onDeleteNode) onDeleteNode(); onClose(); }}
            >
              <Trash2 size={16} /><span>Delete Topic</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
};