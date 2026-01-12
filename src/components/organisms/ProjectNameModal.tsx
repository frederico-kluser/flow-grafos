import React, { useState, useEffect, useRef } from 'react';
import { X, FolderPlus, Edit3 } from 'lucide-react';

interface ProjectNameModalProps {
  isOpen: boolean;
  type: 'create' | 'rename' | 'tutorial';
  initialValue?: string;
  onClose: () => void;
  onConfirm: (name: string) => void;
  t: (key: any) => string;
}

export const ProjectNameModal: React.FC<ProjectNameModalProps> = ({
  isOpen,
  type,
  initialValue = '',
  onClose,
  onConfirm,
  t
}) => {
  const [name, setName] = useState(initialValue);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setName(initialValue);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen, initialValue]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onConfirm(name.trim());
    }
  };

  let title = t('proj_modal_title_create');
  let btnLabel = t('proj_modal_create');
  let Icon = FolderPlus;

  if (type === 'rename') {
    title = t('proj_modal_title_rename');
    btnLabel = t('proj_modal_save');
    Icon = Edit3;
  } else if (type === 'tutorial') {
    title = t('proj_modal_title_tutorial');
    btnLabel = t('proj_modal_save');
  }

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" 
        onClick={type === 'tutorial' ? undefined : onClose} 
      />
      <div className="relative w-full max-w-sm bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 p-6 animate-in zoom-in-95 fade-in duration-200 slide-in-from-bottom-2">
        
        {type !== 'tutorial' && (
          <button 
            onClick={onClose} 
            className="absolute top-4 right-4 p-1 rounded-full text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            <X size={20} />
          </button>
        )}

        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-indigo-100 dark:bg-indigo-900/30 rounded-xl text-indigo-600 dark:text-indigo-400">
            <Icon size={24} />
          </div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">{title}</h2>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-2 mb-6">
            <label className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              {t('proj_modal_label')}
            </label>
            <input
              ref={inputRef}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('proj_modal_placeholder')}
              className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-lg font-medium"
            />
          </div>

          <div className="flex gap-3">
            {type !== 'tutorial' && (
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 rounded-xl font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                {t('modal_cancel')}
              </button>
            )}
            <button
              type="submit"
              disabled={!name.trim()}
              className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl font-bold shadow-lg shadow-indigo-500/20 transition-all active:scale-95"
            >
              {btnLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};