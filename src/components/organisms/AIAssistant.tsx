import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Send, Loader2, Mic, MicOff, BrainCircuit, X, Lightbulb, CheckCircle2 } from 'lucide-react';
import { AIInteractiveResponse, AIPlanOption } from '../../features/ai/gemini';

interface AIAssistantProps {
  onGenerate: (prompt: string) => Promise<AIInteractiveResponse | null>;
  isProcessing: boolean;
  onApplyOption: (option: AIPlanOption) => Promise<AIInteractiveResponse | null>;
}

const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

export const AIAssistant: React.FC<AIAssistantProps> = ({
  onGenerate,
  isProcessing,
  onApplyOption
}) => {
  const [prompt, setPrompt] = useState('');
  const [isListening, setIsListening] = useState(false);
  
  // Stores the response from the previous turn
  const [aiState, setAiState] = useState<AIInteractiveResponse | null>(null);
  
  // Controls whether the modal is open
  const [isModalOpen, setIsModalOpen] = useState(false);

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
    if (!recognitionRef.current) { alert("Voice not supported."); return; }
    if (isListening) recognitionRef.current.stop();
    else { recognitionRef.current.start(); setIsListening(true); }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if(e) e.preventDefault();
    if (!prompt.trim() || isProcessing) return;
    
    // Clear previous state and open modal to show loader
    setAiState(null);
    setIsModalOpen(true);
    
    const response = await onGenerate(prompt);
    
    if (response) {
        setAiState(response);
        setPrompt(''); 
    } else {
        setIsModalOpen(false); // Close if failed
    }
  };

  const handleApply = async () => {
      if (!aiState || aiState.options.length === 0) return;
      
      const option = aiState.options[0]; // Always take the first/only option
      
      // Execute One-Shot apply.
      // We don't wait for a response because in One-Shot mode, the editor returns null immediately.
      await onApplyOption(option);
      
      // Close immediately after applying
      setIsModalOpen(false);
      setAiState(null);
  };

  const handleClose = () => {
    setIsModalOpen(false);
    setAiState(null);
  };

  return (
    <>
      {/* --- AI ARCHITECT MODAL --- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
           {/* Backdrop Blur */}
           <div 
             className="absolute inset-0 bg-black/60 backdrop-blur-md animate-in fade-in duration-300"
             onClick={handleClose}
           />

           <div className="relative w-full max-w-2xl bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-indigo-500/30 p-8 flex flex-col gap-6 animate-in zoom-in-95 fade-in duration-300 slide-in-from-bottom-4">
              
              {/* HEADER */}
              <div className="flex items-start justify-between">
                 <div className="flex items-center gap-4">
                    <div className="p-3 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl text-white shadow-lg">
                       <BrainCircuit size={32} />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white">Scientific Architect</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">One-Shot Map Generator</p>
                    </div>
                 </div>
                 <button onClick={handleClose} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 transition-colors">
                    <X size={24} />
                 </button>
              </div>

              {/* CONTENT AREA */}
              <div className="min-h-[200px] flex flex-col justify-center">
                 {isProcessing ? (
                     // --- LOADER STATE ---
                     <div className="flex flex-col items-center justify-center py-8 gap-4 animate-in fade-in duration-500">
                         <div className="relative">
                            <div className="w-16 h-16 border-4 border-indigo-200 dark:border-indigo-900 rounded-full"></div>
                            <div className="absolute top-0 left-0 w-16 h-16 border-4 border-indigo-500 rounded-full border-t-transparent animate-spin"></div>
                            <Sparkles size={20} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-indigo-500 animate-pulse" />
                         </div>
                         <p className="text-lg font-medium text-gray-600 dark:text-gray-300 animate-pulse">
                            Applying Cognitive Protocols...
                         </p>
                         <p className="text-sm text-gray-400">Structuring via Dual Coding & Gestalt Principles</p>
                     </div>
                 ) : aiState && aiState.options.length > 0 ? (
                     // --- SINGLE OPTION PROPOSAL STATE ---
                     <div className="flex flex-col gap-6 animate-in slide-in-from-right-4 fade-in duration-300">
                        
                        {/* 1. Scientific Rationale */}
                        <div className="bg-indigo-50 dark:bg-indigo-900/20 p-5 rounded-2xl border border-indigo-100 dark:border-indigo-900/50 flex gap-4">
                            <div className="mt-1 text-indigo-600 dark:text-indigo-400">
                                <Lightbulb size={24} />
                            </div>
                            <div>
                                <h4 className="text-sm font-bold text-indigo-900 dark:text-indigo-200 uppercase tracking-wide mb-1">
                                    Scientific Blueprint
                                </h4>
                                <p className="text-gray-800 dark:text-gray-200 leading-relaxed text-base">
                                    {aiState.options[0].reasoning}
                                </p>
                                <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-2 font-medium">
                                    {aiState.question}
                                </p>
                            </div>
                        </div>
                        
                        {/* 2. Stats Preview */}
                         <div className="flex items-center gap-6 px-4 py-2 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
                             <div className="flex flex-col">
                                 <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">New Nodes</span>
                                 <span className="text-xl font-bold text-gray-900 dark:text-white">{aiState.options[0].nodes.length}</span>
                             </div>
                             <div className="h-8 w-px bg-gray-200 dark:bg-gray-700"></div>
                             <div className="flex flex-col">
                                 <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Structure</span>
                                 <span className="text-xl font-bold text-gray-900 dark:text-white capitalize">{aiState.options[0].nodes.length > 5 ? 'Complex' : 'Focused'}</span>
                             </div>
                         </div>

                        {/* 3. Action Button */}
                        <button
                          onClick={handleApply}
                          className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-lg shadow-lg shadow-indigo-500/30 flex items-center justify-center gap-3 transition-all transform hover:scale-[1.02] active:scale-95"
                        >
                           <CheckCircle2 size={24} />
                           Apply Blueprint
                        </button>
                     </div>
                 ) : (
                     // Fallback
                     <div className="text-center text-gray-500">
                        Unable to generate a plan. Please try a different topic.
                     </div>
                 )}
              </div>
           </div>
        </div>
      )}

      {/* --- INPUT BAR --- */}
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-[60] w-full max-w-xl px-4 pointer-events-none">
        <form onSubmit={handleSubmit} className="pointer-events-auto relative group">
          <div className="absolute -inset-0.5 bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 rounded-2xl opacity-75 group-hover:opacity-100 blur transition duration-500"></div>
          <div className="relative flex items-center bg-white dark:bg-gray-900 rounded-2xl p-1 shadow-xl">
            <div className="pl-4 pr-2 text-indigo-500">
              {isProcessing && !isModalOpen ? <Loader2 size={24} className="animate-spin" /> : <Sparkles size={24} />}
            </div>
            <input
              type="text" value={prompt} onChange={(e) => setPrompt(e.target.value)}
              disabled={isProcessing} placeholder={isListening ? "Listening..." : "Generate Mind Map..."}
              className="flex-1 bg-transparent border-none outline-none px-2 py-3.5 text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 font-medium"
            />
            <button type="button" onClick={toggleListening} className={`p-2 mx-1 rounded-xl transition-all ${isListening ? 'bg-red-500 text-white animate-pulse' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'}`}>
               {isListening ? <MicOff size={20} /> : <Mic size={20} />}
            </button>
            <button type="submit" disabled={!prompt.trim() || isProcessing} className="p-3 bg-gray-100 dark:bg-gray-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/30 text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-xl transition-all disabled:opacity-50">
              <Send size={20} className={prompt.trim() ? "translate-x-0.5" : ""} />
            </button>
          </div>
        </form>
      </div>
    </>
  );
};
