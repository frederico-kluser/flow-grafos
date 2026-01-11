import React from 'react';
import { Position } from '../types';
import { Zap, Play, Split, Webhook } from 'lucide-react';

interface ContextMenuProps {
  position: Position;
  onClose: () => void;
  onAddNode: (type: string, label: string) => void;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({ position, onClose, onAddNode }) => {
  // Close menu if clicking outside is handled by a backdrop or logic in parent
  // Here we just render the menu absolute

  const options = [
    { label: 'Trigger', type: 'trigger', icon: Play, color: 'text-emerald-600' },
    { label: 'Action', type: 'action', icon: Zap, color: 'text-blue-600' },
    { label: 'Condition', type: 'condition', icon: Split, color: 'text-amber-600' },
    { label: 'Webhook', type: 'webhook', icon: Webhook, color: 'text-purple-600' },
  ];

  return (
    <div
      className="fixed z-50 bg-white rounded-lg shadow-xl border border-gray-200 py-1 w-48 animate-in fade-in zoom-in-95 duration-100"
      style={{ left: position.x, top: position.y }}
    >
      <div className="px-3 py-2 text-xs font-semibold text-gray-500 border-b border-gray-100 mb-1">
        Add Node
      </div>
      {options.map((opt) => (
        <button
          key={opt.type}
          className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 transition-colors"
          onClick={() => {
            onAddNode(opt.type, `New ${opt.label}`);
            onClose();
          }}
        >
          <opt.icon size={16} className={opt.color} />
          {opt.label}
        </button>
      ))}
    </div>
  );
};