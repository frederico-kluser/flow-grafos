
import React, { useState } from 'react';
import { Key, ExternalLink, ShieldCheck, X, Zap } from 'lucide-react';
import { saveKey } from '../../features/ai/gemini';

interface APIKeyModalProps {
  onSuccess: () => void;
  onManualMode: () => void;
  onClose: () => void;
  t: (key: any) => string;
}

export const APIKeyModal: React.FC<APIKeyModalProps> = ({ onSuccess, onManualMode, onClose, t }) => {
  const [key, setKey] = useState('');

  const handleSave = () => {
    if (key.trim()) {
      saveKey(key.trim());
      onSuccess();
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-md animate-in fade-in duration-300"
        onClick={onClose}
      />

      <div className="relative w-full max-w-md bg-white dark:bg-gray-900 rounded-3xl shadow-2xl border border-indigo-500/30 p-8 flex flex-col gap-6 animate-in zoom-in-95 fade-in duration-300 slide-in-from-bottom-4">
        
        {/* Header */}
        <div className="flex items-center gap-4">
            <div className="p-3 rounded-2xl text-white shadow-lg bg-gradient-to-br from-indigo-500 to-purple-600">
                <Key size={32} />
            </div>
            <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                    {t('apikey_title')}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 mt-1">
                    <ShieldCheck size={12} /> Stored locally in your browser
                </p>
            </div>
            <button onClick={onClose} className="ml-auto p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 transition-colors">
              <X size={20} />
            </button>
        </div>

        <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
            {t('apikey_desc')}
        </p>

        {/* Input */}
        <div>
            <input
                type="password"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder={t('apikey_placeholder')}
                className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-mono text-sm"
                autoFocus
            />
            <div className="mt-2 text-right">
                <a 
                    href="https://aistudio.google.com/app/apikey" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
                >
                    {t('apikey_link')} <ExternalLink size={10} />
                </a>
            </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-3">
            <button
                onClick={handleSave}
                disabled={!key.trim()}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-bold shadow-lg shadow-indigo-500/20 transition-all active:scale-95"
            >
                {t('apikey_save')}
            </button>
            
            <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t border-gray-200 dark:border-gray-700"></div>
                <span className="flex-shrink-0 mx-4 text-xs text-gray-400 font-medium">OR</span>
                <div className="flex-grow border-t border-gray-200 dark:border-gray-700"></div>
            </div>

            <button
                onClick={onManualMode}
                className="w-full py-3 border-2 border-dashed border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-amber-500 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/10 rounded-xl transition-all text-sm font-bold flex items-center justify-center gap-2"
            >
                <Zap size={16} /> {t('apikey_use_manual')}
            </button>
        </div>

      </div>
    </div>
  );
};
