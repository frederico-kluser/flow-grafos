import React, { useState } from 'react';
import { Clipboard, ExternalLink, Sparkles, X, BrainCircuit, Check } from 'lucide-react';
import { parseGeneratedJSON } from '../../features/ai/gemini';

interface AIManualBridgeProps {
  promptToCopy: string;
  onSuccess: (data: any) => void; // Returns parsed JSON or raw string depending on mode
  onClose: () => void;
  title?: string;
  isJsonMode?: boolean; // If true, tries to parse as JSON. If false, returns raw string.
  t: (key: any) => string;
}

const EXTERNAL_AIS = [
  { name: "ChatGPT", url: "https://chatgpt.com/" },
  { name: "Claude", url: "https://claude.ai/" },
  { name: "DeepSeek", url: "https://chat.deepseek.com/" },
  { name: "Gemini", url: "https://gemini.google.com/" }
];

export const AIManualBridge: React.FC<AIManualBridgeProps> = ({ 
  promptToCopy, onSuccess, onClose, title, isJsonMode = true, t 
}) => {
  const [manualInput, setManualInput] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(promptToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Clipboard failed", err);
    }
  };

  const handleApply = () => {
    if (!manualInput.trim()) return;
    setManualError(null);

    try {
      if (isJsonMode) {
        const rawData = parseGeneratedJSON(manualInput);
        onSuccess(rawData);
      } else {
        // Plain text mode (e.g. for Description generation)
        // Clean up markdown quotes if present
        let cleanText = manualInput.trim();
        // Remove surrounding quotes if they exist and match
        if (cleanText.startsWith('"') && cleanText.endsWith('"')) {
            cleanText = cleanText.slice(1, -1);
        }
        onSuccess(cleanText);
      }
      onClose();
    } catch (e) {
      console.error(e);
      setManualError(t('ai_manual_error'));
    }
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-md animate-in fade-in duration-300"
        onClick={onClose}
      />

      <div className="relative w-full max-w-2xl bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-amber-500/30 p-8 flex flex-col gap-6 animate-in zoom-in-95 fade-in duration-300 slide-in-from-bottom-4">
        
        {/* HEADER */}
        <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-2xl text-white shadow-lg bg-gradient-to-br from-amber-500 to-orange-600">
                  <BrainCircuit size={32} />
              </div>
              <div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                      {title || t('ai_manual_title')}
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                      Offline / External AI Mode
                  </p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 transition-colors">
              <X size={24} />
            </button>
        </div>

        {/* Step 1: Info & Links */}
        <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800/30 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-bold">
                  <Clipboard size={18} />
                  Step 1: Copy Prompt
              </div>
              <button 
                onClick={handleCopy}
                className="flex items-center gap-2 px-3 py-1 bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 text-xs font-bold rounded-lg hover:bg-amber-200 transition-colors"
              >
                {copied ? <Check size={12} /> : <Clipboard size={12} />}
                {copied ? "Copied!" : "Copy to Clipboard"}
              </button>
            </div>
            
            <div className="text-sm text-gray-600 dark:text-gray-300 mb-3 font-medium">
                {t('ai_manual_step1')}
            </div>
            <div className="flex flex-wrap gap-2">
                {EXTERNAL_AIS.map(ai => (
                    <a 
                      key={ai.name} href={ai.url} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-xs font-bold text-gray-700 dark:text-gray-200 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-300 transition-all shadow-sm"
                    >
                        {ai.name} <ExternalLink size={10} />
                    </a>
                ))}
            </div>
        </div>

        {/* Step 2 & 3: Instructions */}
        <div className="space-y-1 text-sm text-gray-500 dark:text-gray-400">
            <p>{t('ai_manual_step2')}</p>
            <p>{t('ai_manual_step3')}</p>
        </div>

        {/* Input Area */}
        <div className="relative">
            <textarea
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder={t('ai_manual_placeholder')}
                className="w-full h-40 bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-700 rounded-xl p-4 text-sm font-mono text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-amber-500 outline-none resize-none"
            />
            {manualError && (
                <div className="absolute bottom-4 left-4 right-4 bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-300 px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-2">
                    <X size={12} /> {manualError}
                </div>
            )}
        </div>

        {/* Action Button */}
        <button
            onClick={handleApply}
            disabled={!manualInput.trim()}
            className="w-full py-4 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-bold text-lg shadow-lg shadow-amber-500/20 flex items-center justify-center gap-3 transition-all transform hover:scale-[1.02] active:scale-95"
        >
            <Sparkles size={20} />
            {t('ai_manual_btn')}
        </button>
      </div>
    </div>
  );
};
