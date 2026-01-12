import React from 'react';
import { Position } from '../../shared/types/common';
import { Trash2 } from 'lucide-react';

interface EdgeContextMenuProps {
  position: Position;
  onClose: () => void;
  onDelete: () => void;
  onColorChange: (color: string) => void;
}

const PRESET_COLORS = [
  { label: 'Gold', value: '#d97706' }, // PCB Default
  { label: 'Red', value: '#ef4444' },
  { label: 'Green', value: '#22c55e' },
  { label: 'Blue', value: '#3b82f6' },
  { label: 'White', value: '#f8fafc' },
  { label: 'Purple', value: '#a855f7' },
];

export const EdgeContextMenu: React.FC<EdgeContextMenuProps> = ({ 
  position, onClose, onDelete, onColorChange 
}) => {
  return (
    <div
      className="fixed z-50 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 p-2 w-48 animate-in fade-in zoom-in-95 duration-100 flex flex-col gap-2"
      style={{ left: position.x, top: position.y }}
      onMouseDown={(e) => e.stopPropagation()} 
    >
      <div className="px-2 py-1 text-xs font-semibold text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-gray-700">
        Trace Properties
      </div>

      {/* Color Palette */}
      <div className="px-2">
        <div className="text-xs text-gray-500 dark:text-gray-400 mb-2">Wire Color</div>
        <div className="flex flex-wrap gap-2">
            {PRESET_COLORS.map((c) => (
                <button
                    key={c.value}
                    title={c.label}
                    onClick={() => { onColorChange(c.value); onClose(); }}
                    className="w-6 h-6 rounded-full border border-gray-300 dark:border-gray-600 hover:scale-110 transition-transform shadow-sm"
                    style={{ backgroundColor: c.value }}
                />
            ))}
        </div>
      </div>

      <div className="h-px bg-gray-100 dark:bg-gray-700 my-1" />

      <button
        className="w-full text-left px-2 py-1.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded flex items-center gap-2 transition-colors"
        onClick={() => { onDelete(); onClose(); }}
      >
        <Trash2 size={14} />
        <span>Remove Trace</span>
      </button>
    </div>
  );
};