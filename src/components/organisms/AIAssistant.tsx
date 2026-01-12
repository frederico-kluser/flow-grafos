import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Send, Loader2, Mic, MicOff, ArrowRight, BrainCircuit } from 'lucide-react';
import { AIInteractiveResponse, AIPlanOption } from '../../features/ai/gemini';

interface AIAssistantProps {
  onGenerate: (prompt: string) => Promise<AIInteractiveResponse | null>;
  isProcessing: boolean;
  onApplyOption: (nodes: any[], edges: any[]) => void;
}

// Helper for Web Speech API
const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

export const AIAssistant: React.FC<AIAssistantProps> = ({
  onGenerate,
  isProcessing,
  onApplyOption
}) => {
  const [prompt, setPrompt] = useState('');
  const [isListening, setIsListening] = useState(false);
  
  // Interactive State
  const [aiState, setAiState] = useState<AIInteractiveResponse | null>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setPrompt(transcript);
        setIsListening(false);
        // Auto-submit on voice end? Optional. Let's let user confirm.
      };

      recognition.onerror = (event: any) => {
        console.error("Speech Error", event.error);
        setIsListening(false);
      };

      recognition.onend = () => setIsListening(false);

      recognitionRef.current = recognition;
    }
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) {
        alert("Voice input not supported in this browser.");
        return;
    }
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if(e) e.preventDefault();
    if (!prompt.trim() || isProcessing) return;
    
    // Clear previous options when new prompt is sent
    setAiState(null);
    
    const response = await onGenerate(prompt);
    if (response) {
        setAiState(response);
        setPrompt(''); // Clear prompt on success
    }
  };

  const handleOptionClick = (option: AIPlanOption) => {
      // 1. Apply the pre-generated code (nodes/edges)
      onApplyOption(option.nodes, option.edges);
      
      // 2. Clear state and prepare for next loop
      setAiState(null);
      
      // Optional: Could automatically trigger AI with "Next step" prompt, 
      // but simpler to let user prompt or have a "Continue" button later.
  };

  return (
    <>
      {/* --- AI INTERACTIVE OPTIONS OVERLAY --- */}
      {aiState && (
        <div className="absolute bottom-28 left-1/2 -translate-x-1/2 z-[60] w-full max-w-2xl px-4 animate-in slide-in-from-bottom-5 fade-in duration-300">
           <div className="bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-indigo-500/30 p-6 flex flex-col gap-4">
              <div className="flex items-start gap-3">
                 <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg text-indigo-600 dark:text-indigo-400">
                    <BrainCircuit size={24} />
                 </div>
                 <div className="flex-1">
                    <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-1">AI Strategy</h3>
                    <p className="text-gray-600 dark:text-gray-300 leading-relaxed">{aiState.question}</p>
                 </div>
                 <button 
                   onClick={() => setAiState(null)} 
                   className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                 >
                    <X size={20} />
                 </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                 {aiState.options.map((opt, idx) => (
                    <button
                       key={idx}
                       onClick={() => handleOptionClick(opt)}
                       className="group relative flex flex-col items-start text-left p-4 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-indigo-500 dark:hover:border-indigo-500 bg-white dark:bg-gray-800 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-all duration-200"
                    >
                       <div className="flex items-center justify-between w-full mb-1">
                          <span className="font-bold text-gray-800 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400">{opt.label}</span>
                          <ArrowRight size={16} className="opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all text-indigo-500" />
                       </div>
                       {opt.reasoning && (
                          <span className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2">{opt.reasoning}</span>
                       )}
                       {/* Indicator of impact */}
                       <div className="mt-3 flex gap-2 text-[10px] uppercase font-bold text-gray-400">
                          <span>+{opt.nodes.length} Nodes</span>
                       </div>
                    </button>
                 ))}
              </div>
           </div>
        </div>
      )}

      {/* --- INPUT BAR --- */}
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
              placeholder={isListening ? "Listening..." : "Ask AI to plan your map... (Voice enabled)"}
              className="flex-1 bg-transparent border-none outline-none px-2 py-3.5 text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 font-medium"
            />

            {/* Mic Button */}
            <button
               type="button"
               onClick={toggleListening}
               className={`p-2 mx-1 rounded-xl transition-all ${
                 isListening 
                   ? 'bg-red-500 text-white animate-pulse' 
                   : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
               }`}
               title="Voice Input"
            >
               {isListening ? <MicOff size={20} /> : <Mic size={20} />}
            </button>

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
    </>
  );
};

// Simple X icon for close button (local definition to avoid import issues if not exported)
const X = ({size}:{size:number}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 18 18"/></svg>
);
