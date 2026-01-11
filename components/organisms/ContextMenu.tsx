import React from 'react';
import { Position } from '../../types';
import { AVAILABLE_BLOCKS, getThemeStyles } from '../../config/blocks';
import { Trash2, Pencil } from 'lucide-react';

interface ContextMenuProps {
  position: Position;
  onClose: () => void;
  onAddNode: (type: string, label: string) => void;
  type?: 'canvas' | 'node';
  onDeleteNode?: () => void;
  onEditNode?: () => void;
}

/**
 * A floating context menu.
 * - 'canvas' mode: Shows list of blocks to add.
 * - 'node' mode: Shows actions for the specific node (e.g. Delete).
 *
 * @param {ContextMenuProps} props - The component props.
 * @returns {JSX.Element} The rendered menu.
 */
export const ContextMenu: React.FC<ContextMenuProps> = ({ 
  position, 
  onClose, 
  onAddNode, 
  type = 'canvas', 
  onDeleteNode,
  onEditNode
}) => {
  return (
    <div
      className="fixed z-50 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 py-1 w-56 animate-in fade-in zoom-in-95 duration-100"
      style={{ left: position.x, top: position.y }}
      onMouseDown={(e) => e.stopPropagation()} // Prevent bubbling
    >
      {type === 'canvas' ? (
        <>
          <div className="px-3 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-gray-700 mb-1">
            Add Node
          </div>
          {AVAILABLE_BLOCKS.map((block) => {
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