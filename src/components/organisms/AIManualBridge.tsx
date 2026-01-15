
import React, { useState, useEffect } from 'react';
import { Clipboard, ExternalLink, Sparkles, X, BrainCircuit, Check, Copy } from 'lucide-react';
import { parseGeneratedJSON } from '../../features/ai/gemini';

interface AIManualBridgeProps {
  promptToCopy: string;
  onSuccess: (data: any) => void;
  onClose: () => void;
  title?: string;
  isJsonMode?: boolean; // If true, tries to parse as JSON. If false, returns raw string.
  t: (key: any) => string;
}

const EXTERNAL_AIS = [
  { name: "ChatGPT", url: "https://chatgpt.com/", color: "hover:text-emerald-500 hover:border-emerald-200" },
  { name: "DeepSeek", url: "https://chat.deepseek.com/", color: "hover:text-blue-500 hover:border-blue-200" },
  { name: "Claude", url: "https://claude.ai/", color: "hover:text-orange-500 hover:border-orange-200" },
  { name: "Gemini", url: "https://gemini.google.com/", color: "hover:text-sky-500 hover:border-sky-200" }
];

export const AIManualBridge: React.FC<AIManualBridgeProps> = ({ 
  promptToCopy, onSuccess, onClose, title, isJsonMode = true, t 
}) => {
  const [manualInput, setManualInput] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Auto-Copy on Mount
  useEffect(() => {
    const doCopy = async () => {
        try {
            await navigator.clipboard.writeText(promptToCopy);
            setCopied(true);
            setTimeout(() => setCopied(false), 3000);
        } catch (err) {
            console.error("Auto-copy failed", err);
        }
    };
    doCopy();
  }, [promptToCopy]);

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
        let cleanText = manualInput.trim();
        // Remove surrounding quotes if they exist (common artifact from copy-paste)
        if (cleanText.startsWith('"') && cleanText.endsWith('"')) {
            cleanText = cleanText.slice(1, -1);
        }
        onSuccess(cleanText);
      }
      onClose();
    } catch (e) {
      console.error(e);
      setManualError(t('ai_manual_error') || "Failed to parse. Please paste the full response.");
    }
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-md animate-in fade-in duration-300"
        onClick={onClose}
      />

      <div className="relative w-full max-w-2xl bg-white dark:bg-gray-900/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-amber-500/30 flex flex-col overflow-hidden animate-in zoom-in-95 fade-in duration-300 slide-in-from-bottom-4">
        
        {/* HEADER */}
        <div className="px-8 py-6 flex items-start justify-between bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/10 border-b border-amber-100 dark:border-amber-800/30">
            <div className="flex items-center gap-5">
              <div className="p-3.5 rounded-2xl text-white shadow-lg bg-gradient-to-br from-amber-500 to-orange-600 shadow-amber-500/20">
                  <BrainCircuit size={32} />
              </div>
              <div>
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
                      {title || t('ai_manual_title')}
                  </h3>
                  <p className="text-sm font-medium text-amber-700 dark:text-amber-400 mt-1">
                      Free / Offline AI Mode
                  </p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-gray-400 transition-colors">
              <X size={24} />
            </button>
        </div>

        <div className="p-8 flex flex-col gap-6 max-h-[80vh] overflow-y-auto">
            {/* Step 1: Info & Links */}
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <span className="flex items-center justify-center w-6 h-6 rounded-full bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-400 text-xs">1</span>
                        {t('ai_manual_step1') || "Open an AI Service"}
                    </h4>
                    <span className="text-xs font-medium text-gray-400">Supported Services</span>
                </div>
                
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {EXTERNAL_AIS.map(ai => (
                        <a 
                        key={ai.name} href={ai.url} target="_blank" rel="noopener noreferrer"
                        className={`flex items-center justify-center gap-2 px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-bold text-gray-600 dark:text-gray-300 transition-all shadow-sm group ${ai.color}`}
                        >
                            {ai.name} <ExternalLink size={12} className="opacity-50 group-hover:opacity-100" />
                        </a>
                    ))}
                </div>
            </div>

            {/* Step 2: Copy Prompt */}
            <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800/30 rounded-xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4 transition-all hover:border-amber-300 dark:hover:border-amber-700">
                <div className="space-y-1">
                    <div className="flex items-center gap-2 text-amber-800 dark:text-amber-400 font-bold text-sm">
                        <span className="flex items-center justify-center w-6 h-6 rounded-full bg-amber-200 dark:bg-amber-800 text-amber-900 dark:text-amber-200 text-xs">2</span>
                        {t('ai_manual_step2') || "Paste the prompt"}
                    </div>
                    <p className="text-xs text-amber-700/80 dark:text-amber-400/80 pl-8">
                        We copied the magic code to your clipboard automatically.
                    </p>
                </div>
                <button 
                    onClick={handleCopy}
                    className={`shrink-0 flex items-center gap-2 px-5 py-2.5 text-sm font-bold rounded-xl transition-all shadow-sm ${
                        copied 
                        ? 'bg-green-500 text-white shadow-green-500/20 scale-105' 
                        : 'bg-white dark:bg-amber-900 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-700 hover:bg-amber-50 dark:hover:bg-amber-800'
                    }`}
                >
                    {copied ? <Check size={16} strokeWidth={3} /> : <Copy size={16} />}
                    {copied ? t('ai_manual_copied') : "Copy Again"}
                </button>
            </div>

            {/* Step 3: Input */}
            <div className="space-y-3">
                <h4 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 text-xs">3</span>
                    {t('ai_manual_step3') || "Paste the result here"}
                </h4>
                
                <div className="relative group">
                    <div className="absolute -inset-0.5 bg-gradient-to-r from-amber-500 to-orange-500 rounded-2xl opacity-20 group-hover:opacity-40 transition duration-300 blur"></div>
                    <textarea
                        value={manualInput}
                        onChange={(e) => setManualInput(e.target.value)}
                        placeholder={t('ai_manual_placeholder')}
                        className="relative w-full h-48 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl p-4 text-sm font-mono text-gray-800 dark:text-gray-200 focus:ring-0 outline-none resize-none shadow-inner"
                    />
                    {manualError && (
                        <div className="absolute bottom-4 left-4 right-4 bg-red-50 dark:bg-red-900/80 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-200 px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-2 animate-in slide-in-from-bottom-2">
                            <X size={14} /> {manualError}
                        </div>
                    )}
                </div>
            </div>

            {/* Footer Action */}
            <button
                onClick={handleApply}
                disabled={!manualInput.trim()}
                className="w-full py-4 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-bold text-lg shadow-xl shadow-amber-500/20 flex items-center justify-center gap-3 transition-all transform hover:scale-[1.01] active:scale-95"
            >
                <Sparkles size={20} className="fill-white/20" />
                {t('ai_manual_btn')}
            </button>
        </div>
      </div>
    </div>
  );
};
