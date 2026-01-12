import React, { useState, useEffect, useRef } from 'react';
import { NodeData, NodeType } from '../../features/graph/types';
import { X, Check, Upload, AlignLeft } from 'lucide-react';
import { AVAILABLE_BLOCKS } from '../../features/graph/config/blocks';

interface EditNodeModalProps {
  node: NodeData;
  isOpen: boolean;
  onClose: () => void;
  onSave: (id: string, label: string, type: NodeType, data: Record<string, any>) => void;
}

export const EditNodeModal: React.FC<EditNodeModalProps> = ({ node, isOpen, onClose, onSave }) => {
  const [label, setLabel] = useState(node.label);
  const [type, setType] = useState<NodeType>(node.type);
  const [description, setDescription] = useState<string>((node.data?.description as string) || '');
  const [imageUrl, setImageUrl] = useState<string>((node.data?.imageUrl as string) || '');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setLabel(node.label);
      setType(node.type);
      setDescription((node.data?.description as string) || '');
      setImageUrl((node.data?.imageUrl as string) || '');
    }
  }, [isOpen, node]);

  if (!isOpen) return null;

  const isMindMapNode = node.type === 'mindmap_node';
  const availableTypes = AVAILABLE_BLOCKS.filter(b => b.mode !== 'mindmap');

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Preserve existing data, merge new fields
    const newData = { ...node.data, imageUrl, description };
    onSave(node.id, label, type, newData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-gray-200 dark:border-gray-700">
        
        <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-800/50">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white">Edit Node</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          
          {/* Label Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Node Name</label>
            <input 
              type="text" 
              value={label} 
              onChange={(e) => setLabel(e.target.value)} 
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all" 
              autoFocus 
            />
          </div>

          {/* Description Input (New) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              <div className="flex items-center gap-1.5">
                <AlignLeft size={14} /> Description
              </div>
            </label>
            <textarea 
              value={description} 
              onChange={(e) => setDescription(e.target.value)} 
              placeholder="Add notes or details..."
              rows={3}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none" 
            />
          </div>

          {/* Image Attachment Section */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Attach Image</label>
            
            <div className="flex gap-2">
              <input 
                type="text" 
                placeholder="https://..." 
                value={imageUrl} 
                onChange={(e) => setImageUrl(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              />
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*" 
                onChange={handleFileUpload} 
              />
              <button 
                type="button" 
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-2 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                title="Upload Image"
              >
                <Upload size={18} />
              </button>
            </div>

            {/* Image Preview */}
            {imageUrl && (
              <div className="mt-2 relative group rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 h-32 bg-gray-50 dark:bg-gray-900">
                 <img src={imageUrl} alt="Preview" className="w-full h-full object-contain" />
                 <button 
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                 >
                   <X size={14} />
                 </button>
              </div>
            )}
          </div>
          
          {/* Node Type Selector (Hidden for MindMap) */}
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