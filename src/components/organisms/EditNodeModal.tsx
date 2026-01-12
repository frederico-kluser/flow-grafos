import React, { useState, useEffect } from 'react';
import { NodeData, NodeType } from '../../features/graph/types';
import { X, Check } from 'lucide-react';
import { AVAILABLE_BLOCKS } from '../../features/graph/config/blocks';

interface EditNodeModalProps {
  node: NodeData;
  isOpen: boolean;
  onClose: () => void;
  onSave: (id: string, label: string, type: NodeType) => void;
}

export const EditNodeModal: React.FC<EditNodeModalProps> = ({ node, isOpen, onClose, onSave }) => {
  const [label, setLabel] = useState(node.label);
  const [type, setType] = useState<NodeType>(node.type);

  useEffect(() => {
    if (isOpen) {
      setLabel(node.label);
      setType(node.type);
    }
  }, [isOpen, node]);

  if (!isOpen) return null;

  const isMindMapNode = node.type === 'mindmap_node';

  // Filter blocks: Exclude Mind Map nodes from the list if we are editing a normal node.
  // We strictly only allow switching between Flow-compatible blocks.
  const availableTypes = AVAILABLE_BLOCKS.filter(b => b.mode !== 'mindmap');

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-gray-200 dark:border-gray-700">
        <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-800/50">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white">Edit Node</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"><X size={20} /></button>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); onSave(node.id, label, type); onClose(); }} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Node Name</label>
            <input type="text" value={label} onChange={(e) => setLabel(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all" autoFocus />
          </div>
          
          {/* Hide Node Type selector completely for Mind Map nodes */}
          {!isMindMapNode && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Node Type</label>
                <select 
                  value={type} 
                  onChange={(e) => setType(e.target.value as NodeType)} 
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                >
                  {availableTypes.map((block) => (
                    <option key={block.type} value={block.type}>{block.theme.name} ({block.label})</option>
                  ))}
                </select>
                <p className="text-xs text-amber-600 mt-1">Warning: Changing type may break existing connections.</p>
              </div>
          )}

          <div className="pt-2 flex justify-end gap-3">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-2 transition-colors shadow-sm"><Check size={16} />Save Changes</button>
          </div>
        </form>
      </div>
    </div>
  );
};