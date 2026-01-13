import React, { useState, useEffect, useRef } from 'react';
import { NodeData, NodeType, ChecklistItem } from '../../features/graph/types';
import { X, Check, Upload, AlignLeft, Image as ImageIcon, Palette, Shapes, Sparkles, CheckSquare, Plus, Trash2 } from 'lucide-react';
import { COLOR_PALETTE } from '../../shared/utils/color';
import { NODE_SHAPES, getShapeClass } from '../../features/graph/config/shapes';
import { generateNodeDescription, hasAPIKey, constructDescriptionPrompt } from '../../features/ai/gemini';
import { AIManualBridge } from './AIManualBridge';
import { generateId } from '../../shared/utils/id-generator';

interface EditNodeModalProps {
  node: NodeData;
  isOpen: boolean;
  onClose: () => void;
  onSave: (id: string, label: string, type: NodeType, data: Record<string, any>, color?: string) => void;
  t: (key: any) => string;
}

export const EditNodeModal: React.FC<EditNodeModalProps> = ({ node, isOpen, onClose, onSave, t }) => {
  const [label, setLabel] = useState(node.label);
  const [description, setDescription] = useState<string>((node.data?.description as string) || '');
  const [imageUrl, setImageUrl] = useState<string>((node.data?.imageUrl as string) || '');
  const [color, setColor] = useState<string | undefined>(node.color);
  const [shape, setShape] = useState<string>((node.data?.shape as string) || 'standard');
  const [checklist, setChecklist] = useState<ChecklistItem[]>(node.data?.checklist || []);
  const [newItemText, setNewItemText] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [manualModePrompt, setManualModePrompt] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setLabel(node.label);
      setDescription((node.data?.description as string) || '');
      setImageUrl((node.data?.imageUrl as string) || '');
      setColor(node.color);
      setShape((node.data?.shape as string) || 'standard');
      setChecklist(node.data?.checklist || []);
    }
  }, [isOpen, node]);

  if (!isOpen) return null;

  const handleFileUpload = (file: File) => {
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => { setImageUrl(reader.result as string); };
      reader.readAsDataURL(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) handleFileUpload(e.dataTransfer.files[0]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newData = { ...node.data, imageUrl, description, shape, checklist };
    onSave(node.id, label, node.type, newData, color);
    onClose();
  };

  const addChecklistItem = () => {
    if (!newItemText.trim()) return;
    const newItem: ChecklistItem = { id: generateId(), text: newItemText.trim(), completed: false };
    setChecklist([...checklist, newItem]); setNewItemText('');
  };

  const toggleChecklistItem = (id: string) => setChecklist(prev => prev.map(item => item.id === id ? { ...item, completed: !item.completed } : item));
  const deleteChecklistItem = (id: string) => setChecklist(prev => prev.filter(item => item.id !== id));

  const handleGenerateDescription = async () => {
    if (isGenerating) return;
    setIsGenerating(true);
    if (hasAPIKey()) {
        try {
            const desc = await generateNodeDescription(label, "Expanding on the concept.", 'en');
            setDescription(prev => prev + (prev ? "\n\n" : "") + desc);
        } catch (e) { console.error(e); alert("AI Generation failed."); } finally { setIsGenerating(false); }
    } else {
        const prompt = constructDescriptionPrompt(label, "Expand on this topic.", 'en');
        setManualModePrompt(prompt); setIsGenerating(false); 
    }
  };

  const previewShapeClass = getShapeClass(shape);
  let headerRadius = 'rounded-t-xl';
  if (previewShapeClass.includes('rounded-none')) headerRadius = 'rounded-none';
  if (previewShapeClass.includes('rounded-[2rem]')) headerRadius = 'rounded-t-[2rem]';
  if (previewShapeClass.includes('rounded-full')) headerRadius = 'rounded-t-3xl';

  return (
    <>
      {manualModePrompt && <AIManualBridge promptToCopy={manualModePrompt} title={t('modal_gen_desc')} isJsonMode={false} onSuccess={(text) => { setDescription(prev => prev + (prev ? "\n\n" : "") + text); setManualModePrompt(null); }} onClose={() => setManualModePrompt(null)} t={t} />}

      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity" onClick={onClose} />
        
        <div className="relative bg-white dark:bg-[#282a36] rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col md:flex-row border border-gray-200 dark:border-[#44475a] animate-in fade-in zoom-in-95 duration-200 h-[90vh] md:h-auto">
          
          <div className="w-full md:w-[280px] bg-gray-50 dark:bg-[#282a36] p-5 flex flex-col gap-6 border-r border-gray-100 dark:border-[#44475a] overflow-y-auto">
              <div>
                  <h3 className="text-xs font-bold text-gray-400 dark:text-[#6272a4] uppercase tracking-wider mb-3">{t('modal_preview')}</h3>
                  <div className={`shadow-lg bg-white dark:bg-[#282a36] border border-gray-200 dark:border-[#44475a] transition-all duration-300 ${previewShapeClass}`}>
                  <div className={`p-3 transition-colors duration-300 ${headerRadius}`} style={{ backgroundColor: color || '#64748B' }}>
                      <div className="flex gap-2 items-center">
                          <div className="w-6 h-6 rounded-lg bg-white/20 backdrop-blur-sm" />
                          <div>
                              <div className="h-2 w-16 rounded bg-white/40 mb-1" />
                              <div className="h-1.5 w-8 rounded bg-white/20" />
                          </div>
                      </div>
                  </div>
                  <div className="p-4 space-y-2 min-h-[80px]">
                      <div className="h-2 w-full bg-gray-100 dark:bg-[#44475a] rounded" />
                      <div className="h-2 w-2/3 bg-gray-100 dark:bg-[#44475a] rounded" />
                      {checklist.length > 0 && (
                          <div className="mt-2 flex gap-1">
                              <div className="w-3 h-3 rounded-sm bg-[#bd93f9]/20 border border-[#bd93f9]"></div>
                              <div className="h-3 w-1/2 bg-gray-100 dark:bg-[#44475a] rounded"></div>
                          </div>
                      )}
                  </div>
                  </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-500 dark:text-[#f8f8f2] uppercase tracking-wider mb-3 flex items-center gap-2"><Palette size={12} /> {t('ctx_color')}</label>
                <div className="grid grid-cols-5 gap-2">
                    <button type="button" onClick={() => setColor(undefined)} title="Default" className={`w-8 h-8 rounded-full border flex items-center justify-center transition-transform hover:scale-110 ${!color ? 'ring-2 ring-offset-2 ring-gray-400 border-gray-400' : 'border-gray-300 dark:border-[#44475a]'}`}><X size={14} className="text-gray-400" /></button>
                    {COLOR_PALETTE.map((c) => (
                      <button type="button" key={c} onClick={() => setColor(c)} className={`w-8 h-8 rounded-full transition-transform hover:scale-110 shadow-sm ${color === c ? 'ring-2 ring-offset-2 ring-[#bd93f9] scale-110' : ''}`} style={{ backgroundColor: c }} />
                    ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-500 dark:text-[#f8f8f2] uppercase tracking-wider mb-3 flex items-center gap-2"><Shapes size={12} /> {t('modal_format')}</label>
                <div className="grid grid-cols-2 gap-2">
                    {NODE_SHAPES.map((s) => (
                      <button type="button" key={s.id} onClick={() => setShape(s.id)} className={`px-2 py-2 text-xs font-medium text-gray-600 dark:text-[#f8f8f2] border rounded-lg transition-all hover:bg-white dark:hover:bg-[#44475a] flex items-center gap-2 ${shape === s.id ? 'bg-white dark:bg-[#44475a] border-[#bd93f9] ring-1 ring-[#bd93f9] text-[#bd93f9]' : 'border-transparent hover:border-gray-200 dark:hover:border-[#6272a4]'}`}>
                          <div className={`w-3 h-3 bg-current opacity-50 ${s.className}`}></div>{s.name}
                      </button>
                    ))}
                </div>
              </div>
          </div>

          <div className="flex-1 flex flex-col h-full overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 dark:border-[#44475a] flex justify-between items-center bg-white dark:bg-[#282a36] sticky top-0 z-10">
                <h2 className="text-xl font-bold text-gray-900 dark:text-[#f8f8f2]">{t('modal_edit_title')}</h2>
                <button type="button" onClick={onClose} className="p-1 rounded-full text-gray-400 hover:bg-gray-100 dark:hover:bg-[#44475a] transition-colors"><X size={24} /></button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto flex-1">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700 dark:text-[#f8f8f2]">{t('modal_name')}</label>
                  <input type="text" value={label} onChange={(e) => setLabel(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-[#44475a] bg-white dark:bg-[#282a36] text-gray-900 dark:text-[#f8f8f2] focus:ring-2 focus:ring-[#bd93f9] outline-none transition-all" autoFocus />
                </div>

                <div className="space-y-1.5">
                    <label className="text-sm font-medium text-gray-700 dark:text-[#f8f8f2] flex items-center gap-2"><CheckSquare size={16} /> Checklist</label>
                    <div className="border border-gray-200 dark:border-[#44475a] rounded-lg overflow-hidden bg-gray-50 dark:bg-[#44475a]/30">
                        {checklist.length > 0 && (
                            <div className="divide-y divide-gray-100 dark:divide-[#44475a] max-h-40 overflow-y-auto">
                                {checklist.map(item => (
                                    <div key={item.id} className="flex items-center gap-2 px-3 py-2 hover:bg-white dark:hover:bg-[#44475a] transition-colors group">
                                        <input type="checkbox" checked={item.completed} onChange={() => toggleChecklistItem(item.id)} className="w-4 h-4 rounded border-gray-300 text-[#bd93f9] focus:ring-[#bd93f9] cursor-pointer" />
                                        <span className={`flex-1 text-sm ${item.completed ? 'line-through text-gray-400' : 'text-gray-700 dark:text-[#f8f8f2]'}`}>{item.text}</span>
                                        <button type="button" onClick={() => deleteChecklistItem(item.id)} className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-[#ff5555] transition-all"><Trash2 size={14} /></button>
                                    </div>
                                ))}
                            </div>
                        )}
                        <div className="flex items-center gap-2 px-3 py-2 border-t border-gray-200 dark:border-[#44475a] bg-white dark:bg-[#282a36]">
                            <Plus size={16} className="text-gray-400" />
                            <input type="text" value={newItemText} onChange={(e) => setNewItemText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addChecklistItem())} placeholder="Add an item..." className="flex-1 bg-transparent border-none outline-none text-sm text-gray-800 dark:text-[#f8f8f2] placeholder-gray-400" />
                            <button type="button" onClick={addChecklistItem} disabled={!newItemText.trim()} className="text-xs font-bold text-[#bd93f9] disabled:opacity-50 hover:bg-[#bd93f9]/10 px-2 py-1 rounded">Add</button>
                        </div>
                    </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                      <label className="text-sm font-medium text-gray-700 dark:text-[#f8f8f2] flex items-center gap-2"><AlignLeft size={16} /> {t('modal_desc')}</label>
                      <button type="button" onClick={handleGenerateDescription} disabled={isGenerating || !label.trim()} className="text-xs flex items-center gap-1 text-[#bd93f9] font-bold hover:underline disabled:opacity-50"><Sparkles size={12} />{t('modal_gen_desc') || "Auto-Generate"}</button>
                  </div>
                  <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="# Header\n- List item" rows={4} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-[#44475a] bg-white dark:bg-[#282a36] text-gray-900 dark:text-[#f8f8f2] text-sm focus:ring-2 focus:ring-[#bd93f9] outline-none resize-none font-mono" />
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700 dark:text-[#f8f8f2] flex items-center gap-2"><ImageIcon size={16} /> {t('modal_attach')}</label>
                  {imageUrl ? (
                    <div className="relative group rounded-xl overflow-hidden border border-gray-200 dark:border-[#44475a] h-32 bg-gray-50 dark:bg-[#44475a]/30 flex items-center justify-center">
                      <img src={imageUrl} alt="Preview" className="max-w-full max-h-full object-contain" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                          <button type="button" onClick={() => setImageUrl('')} className="px-3 py-1.5 bg-[#ff5555] text-white text-xs font-bold rounded-lg hover:bg-[#ff5555]/80 transition-colors">{t('modal_remove')}</button>
                          <button type="button" onClick={() => fileInputRef.current?.click()} className="px-3 py-1.5 bg-white text-gray-900 text-xs font-bold rounded-lg hover:bg-gray-100 transition-colors">{t('modal_change')}</button>
                      </div>
                    </div>
                  ) : (
                    <div className={`border-2 border-dashed rounded-xl h-24 flex flex-col items-center justify-center gap-2 transition-all cursor-pointer ${isDragOver ? 'border-[#bd93f9] bg-[#bd93f9]/10' : 'border-gray-300 dark:border-[#44475a] hover:border-gray-400 dark:hover:border-[#6272a4] bg-gray-50 dark:bg-[#44475a]/30'}`} onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }} onDragLeave={() => setIsDragOver(false)} onDrop={handleDrop} onClick={() => fileInputRef.current?.click()}>
                      <div className="p-2 bg-white dark:bg-[#282a36] rounded-full shadow-sm"><Upload size={20} className="text-gray-400" /></div>
                      <div className="text-center"><p className="text-sm font-medium text-gray-600 dark:text-[#f8f8f2]">{t('modal_drag')}</p></div>
                    </div>
                  )}
                  <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={(e) => e.target.files && handleFileUpload(e.target.files[0])} />
                </div>

                <div className="pt-4 flex justify-end gap-3 mt-auto border-t border-gray-100 dark:border-[#44475a]">
                  <button type="button" onClick={onClose} className="px-5 py-2.5 text-sm font-medium text-gray-700 dark:text-[#f8f8f2] hover:bg-gray-100 dark:hover:bg-[#44475a] rounded-xl transition-colors">{t('modal_cancel')}</button>
                  <button type="submit" className="px-5 py-2.5 text-sm font-bold text-white bg-[#bd93f9] hover:bg-[#a77bf3] rounded-xl flex items-center gap-2 transition-colors shadow-lg"><Check size={18} />{t('modal_save')}</button>
                </div>
              </form>
          </div>
        </div>
      </div>
    </>
  );
};