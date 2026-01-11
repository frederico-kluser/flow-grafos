import React from 'react';
import { Position, EditorMode } from '../../types';
import { AVAILABLE_BLOCKS, getThemeStyles } from '../../config/blocks';
import { Trash2, Pencil } from 'lucide-react';

interface ContextMenuProps {
  position: Position;
  mode: EditorMode;
  onClose: () => void;
  onAddNode: (type: string, label: string) => void;
  type?: 'canvas' | 'node';
  onDeleteNode?: () => void;
  onEditNode?: () => void;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({ 
  position, 
  mode,
  onClose, 
  onAddNode, 
  type = 'canvas', 
  onDeleteNode,
  onEditNode
}) => {
  
  // Filter blocks based on current mode
  const filteredBlocks = AVAILABLE_BLOCKS.filter(b => b.mode === mode || b.mode === 'both');

  // If in MindMap mode, we do NOT show the canvas menu for adding nodes (user must use handles)
  if (mode === 'mindmap' && type === 'canvas') {
    return null; 
  }

  return (
    <div
      className="fixed z-50 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 py-1 w-56 animate-in fade-in zoom-in-95 duration-100"
      style={{ left: position.x, top: position.y }}
      onMouseDown={(e) => e.stopPropagation()} 
    >
      {type === 'canvas' ? (
        <>
          <div className="px-3 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-gray-700 mb-1">
            Add Node
          </div>
          {filteredBlocks.map((block) => {
            const styles = getThemeStyles(block.theme.color);
            const Icon = block.theme.icon;
            
            return (
              <button
                key={block.type}
                className="w-full text-left px-3 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 transition-colors"
                onClick={() => {
                  onAddNode(block.type, block.label);
                  onClose();
                }}
              >
                <div className="p-1 rounded" style={styles.headerStyle}>
                  <Icon size={14} />
                </div>
                <span>{block.theme.name}</span>
              </button>
            );
          })}
        </>
      ) : (
        <>
          <div className="px-3 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-gray-700 mb-1">
            Node Actions
          </div>
          
          <button
            className="w-full text-left px-3 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 transition-colors"
            onClick={() => {
              if (onEditNode) onEditNode();
              onClose();
            }}
          >
            <Pencil size={16} className="text-blue-500" />
            <span>Edit Node</span>
          </button>

          <button
            className="w-full text-left px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2 transition-colors"
            onClick={() => {
              if (onDeleteNode) onDeleteNode();
              onClose();
            }}
          >
            <Trash2 size={16} />
            <span>Delete Node</span>
          </button>
        </>
      )}
    </div>
  );
};