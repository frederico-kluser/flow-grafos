import React, { useState } from 'react';
import { Sparkles, Send, Loader2, X, Check } from 'lucide-react';

interface AIAssistantProps {
  onGenerate: (prompt: string) => Promise<void>;
  isProcessing: boolean;
  approvalMode: boolean;
  onApprove: () => void;
  onDiscard: () => void;
}

export const AIAssistant: React.FC<AIAssistantProps> = ({
  onGenerate,
  isProcessing,
  approvalMode,
  onApprove,
  onDiscard
}) => {
  const [prompt, setPrompt] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isProcessing) return;
    onGenerate(prompt);
    setPrompt('');
  };

  if (approvalMode) {
    return (
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-[60] w-full max-w-lg px-4 animate-in slide-in-from-bottom-5 fade-in duration-300">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border-2 border-indigo-500 p-4 flex flex-col items-center gap-3">
          <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold">
            <Sparkles size={20} className="fill-current animate-pulse" />
            <span>AI Suggestion Ready</span>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-300 text-center">
            Review the generated structure on the canvas.
          </p>
          <div className="flex gap-3 w-full mt-1">
            <button
              onClick={onDiscard}
              className="flex-1 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 font-medium flex items-center justify-center gap-2 transition-colors"
            >
              <X size={18} /> Discard
            </button>
            <button
              onClick={onApprove}
              className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-lg shadow-indigo-500/30 flex items-center justify-center gap-2 transition-colors"
            >
              <Check size={18} /> Approve
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-[60] w-full max-w-xl px-4 pointer-events-none">
      <form 
        onSubmit={handleSubmit}
        className="pointer-events-auto relative group"
      >
        <div className="absolute -inset-0.5 bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 rounded-2xl opacity-75 group-hover:opacity-100 blur transition duration-500"></div>
        <div className="relative flex items-center bg-white dark:bg-gray-900 rounded-2xl p-1 shadow-xl">
          <div className="pl-4 pr-2 text-indigo-500">
            {isProcessing ? (
              <Loader2 size={24} className="animate-spin" />
            ) : (
              <Sparkles size={24} />
            )}
          </div>
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={isProcessing}
            placeholder="Ask AI to map ideas... (e.g. 'Project Roadmap for 2024')"
            className="flex-1 bg-transparent border-none outline-none px-2 py-3.5 text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 font-medium"
          />
          <button
            type="submit"
            disabled={!prompt.trim() || isProcessing}
            className="p-3 bg-gray-100 dark:bg-gray-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/30 text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send size={20} className={prompt.trim() ? "translate-x-0.5" : ""} />
          </button>
        </div>
      </form>
    </div>
  );
};