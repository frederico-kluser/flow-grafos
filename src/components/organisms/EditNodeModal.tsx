import React, { useState, useEffect, useRef } from 'react';
import { NodeData, NodeType } from '../../features/graph/types';
import { X, Check, Upload, AlignLeft, Image as ImageIcon, Palette } from 'lucide-react';
import { COLOR_PALETTE, getContrastColor } from '../../shared/utils/color';

interface EditNodeModalProps {
  node: NodeData;
  isOpen: boolean;
  onClose: () => void;
  onSave: (id: string, label: string, type: NodeType, data: Record<string, any>, color?: string) => void;
}

export const EditNodeModal: React.FC<EditNodeModalProps> = ({ node, isOpen, onClose, onSave }) => {
  const [label, setLabel] = useState(node.label);
  const [description, setDescription] = useState<string>((node.data?.description as string) || '');
  const [imageUrl, setImageUrl] = useState<string>((node.data?.imageUrl as string) || '');
  const [color, setColor] = useState<string | undefined>(node.color);
  
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setLabel(node.label);
      setDescription((node.data?.description as string) || '');
      setImageUrl((node.data?.imageUrl as string) || '');
      setColor(node.color);
    }
  }, [isOpen, node]);

  if (!isOpen) return null;

  const handleFileUpload = (file: File) => {
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newData = { ...node.data, imageUrl, description };
    onSave(node.id, label, node.type, newData, color);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity" onClick={onClose} />
      
      <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col md:flex-row border border-gray-200 dark:border-gray-700 animate-in fade-in zoom-in-95 duration-200">
        
        {/* --- LEFT SIDE: Visual Preview & Palette --- */}
        <div className="w-full md:w-1/3 bg-gray-50 dark:bg-gray-950 p-6 flex flex-col gap-6 border-r border-gray-100 dark:border-gray-800">
            <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider flex items-center gap-2">
               <Palette size={14} /> Appearance
            </h3>
            
            {/* 1. Preview Card */}
            <div className="rounded-xl overflow-hidden shadow-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 scale-90 md:scale-100 origin-top-left transition-all duration-300">
               <div className="p-3 transition-colors duration-300" style={{ backgroundColor: color || '#64748B' }}>
                 <div className="flex gap-2 items-center">
                    <div className="w-8 h-8 rounded-lg bg-white/20 backdrop-blur-sm" />
                    <div>
                        <div className="h-3 w-20 rounded bg-white/40 mb-1" />
                        <div className="h-2 w-10 rounded bg-white/20" />
                    </div>
                 </div>
               </div>
               <div className="p-4 space-y-2">
                 <div className="h-2 w-full bg-gray-100 dark:bg-gray-700 rounded" />
                 <div className="h-2 w-2/3 bg-gray-100 dark:bg-gray-700 rounded" />
               </div>
            </div>

            {/* 2. Color Palette */}
            <div>
               <label className="block text-xs font-semibold text-gray-500 mb-3">Topic Color</label>
               <div className="grid grid-cols-5 gap-2">
                  <button 
                     onClick={() => setColor(undefined)}
                     title="Default"
                     className={`w-6 h-6 rounded-full border flex items-center justify-center transition-transform hover:scale-110 ${!color ? 'ring-2 ring-offset-2 ring-gray-400 border-gray-400' : 'border-gray-300 dark:border-gray-700'}`}
                  >
                    <X size={12} className="text-gray-400" />
                  </button>
                  {COLOR_PALETTE.map((c) => (
                    <button
                      key={c}
                      onClick={() => setColor(c)}
                      className={`w-6 h-6 rounded-full transition-transform hover:scale-110 shadow-sm ${color === c ? 'ring-2 ring-offset-2 ring-blue-500 scale-110' : ''}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
               </div>
            </div>
        </div>

        {/* --- RIGHT SIDE: Form Inputs --- */}
        <div className="flex-1 flex flex-col h-[80vh] md:h-auto overflow-y-auto">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center bg-white dark:bg-gray-900 sticky top-0 z-10">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Edit Topic</h2>
              <button onClick={onClose} className="p-1 rounded-full text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Topic Name</label>
                <input 
                  type="text" 
                  value={label} 
                  onChange={(e) => setLabel(e.target.value)} 
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all" 
                  autoFocus 
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
                   <AlignLeft size={16} /> Description
                </label>
                <textarea 
                  value={description} 
                  onChange={(e) => setDescription(e.target.value)} 
                  placeholder="Enter details..."
                  rows={4}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none" 
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
                   <ImageIcon size={16} /> Attachment
                </label>
                
                {imageUrl ? (
                  <div className="relative group rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 h-48 bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
                     <img src={imageUrl} alt="Preview" className="max-w-full max-h-full object-contain" />
                     <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <button type="button" onClick={() => setImageUrl('')} className="px-3 py-1.5 bg-red-500 text-white text-xs font-bold rounded-lg hover:bg-red-600 transition-colors">Remove</button>
                        <button type="button" onClick={() => fileInputRef.current?.click()} className="px-3 py-1.5 bg-white text-gray-900 text-xs font-bold rounded-lg hover:bg-gray-100 transition-colors">Change</button>
                     </div>
                  </div>
                ) : (
                  <div 
                    className={`border-2 border-dashed rounded-xl h-32 flex flex-col items-center justify-center gap-2 transition-all cursor-pointer ${isDragOver ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-gray-300 dark:border-gray-700 hover:border-gray-400 dark:hover:border-gray-600 bg-gray-50 dark:bg-gray-800/50'}`}
                    onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                    onDragLeave={() => setIsDragOver(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <div className="p-2 bg-white dark:bg-gray-800 rounded-full shadow-sm"><Upload size={20} className="text-gray-400" /></div>
                    <div className="text-center"><p className="text-sm font-medium text-gray-600 dark:text-gray-300">Click or drag image here</p></div>
                  </div>
                )}
                <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={(e) => e.target.files && handleFileUpload(e.target.files[0])} />
              </div>

              <div className="pt-4 flex justify-end gap-3 mt-auto">
                <button type="button" onClick={onClose} className="px-5 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors">Cancel</button>
                <button type="submit" className="px-5 py-2.5 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl flex items-center gap-2 transition-colors shadow-lg shadow-blue-500/30"><Check size={18} />Save Changes</button>
              </div>
            </form>
        </div>
      </div>
    </div>
  );
};