import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Send, Loader2, Mic, MicOff, BrainCircuit, X, Lightbulb, CheckCircle2, FileText, UploadCloud } from 'lucide-react';
import { AIInteractiveResponse, AIPlanOption, hasAPIKey, constructMindMapPrompt } from '../../features/ai/gemini';
import { generateId } from '../../shared/utils/id-generator';
import { AIManualBridge } from './AIManualBridge';

interface AIAssistantProps {
  onGenerate: (prompt: string) => Promise<AIInteractiveResponse | null>;
  isProcessing: boolean;
  onApplyOption: (option: AIPlanOption) => Promise<AIInteractiveResponse | null>;
  t: (key: any) => string;
}

interface AttachedFile {
  name: string;
  content: string;
}

const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

export const AIAssistant: React.FC<AIAssistantProps> = ({
  onGenerate,
  isProcessing,
  onApplyOption,
  t
}) => {
  const [prompt, setPrompt] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [aiState, setAiState] = useState<AIInteractiveResponse | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // File Context State
  const [attachedFiles, setAttachedFiles] = useState<AttachedFile[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  
  // Manual Mode Bridge State
  const [isManualMode, setIsManualMode] = useState(false);
  const [manualPromptString, setManualPromptString] = useState('');

  const recognitionRef = useRef<any>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const dragCounter = useRef(0); // To prevent flickering when dragging over child elements

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const newHeight = Math.min(textareaRef.current.scrollHeight, 150); // Max height 150px
      textareaRef.current.style.height = `${newHeight}px`;
    }
  }, [prompt]);

  // Global Drag & Drop Listeners
  useEffect(() => {
    const handleWindowDragEnter = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      dragCounter.current += 1;
      if (e.dataTransfer && e.dataTransfer.types.indexOf('Files') > -1) {
        setIsDragOver(true);
      }
    };

    const handleWindowDragLeave = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      dragCounter.current -= 1;
      if (dragCounter.current === 0) {
        setIsDragOver(false);
      }
    };

    const handleWindowDragOver = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      // Necessary to allow dropping
    };

    const handleWindowDrop = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      dragCounter.current = 0;
      setIsDragOver(false);
      // If dropped outside the specific drop zone, we just cancel the state
      // The specific onDrop handler on the component will handle the file if dropped there
    };

    window.addEventListener('dragenter', handleWindowDragEnter);
    window.addEventListener('dragleave', handleWindowDragLeave);
    window.addEventListener('dragover', handleWindowDragOver);
    window.addEventListener('drop', handleWindowDrop);

    return () => {
      window.removeEventListener('dragenter', handleWindowDragEnter);
      window.removeEventListener('dragleave', handleWindowDragLeave);
      window.removeEventListener('dragover', handleWindowDragOver);
      window.removeEventListener('drop', handleWindowDrop);
    };
  }, []);

  useEffect(() => {
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US'; 

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setPrompt(prev => prev + (prev ? ' ' : '') + transcript);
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

  // --- DRAG AND DROP LOGIC (Component Level) ---
  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    dragCounter.current = 0;

    const files = (Array.from(e.dataTransfer.files) as File[]).filter(
      file => file.name.endsWith('.md') || file.name.endsWith('.txt') || file.type === 'text/markdown' || file.type === 'text/plain'
    );

    if (files.length === 0) return;

    const newAttachments: AttachedFile[] = [];

    for (const file of files) {
      try {
        const text = await file.text();
        newAttachments.push({ name: file.name, content: text });
      } catch (err) {
        console.error("Failed to read file", file.name, err);
      }
    }

    setAttachedFiles(prev => [...prev, ...newAttachments]);
  };

  const removeFile = (index: number) => {
    setAttachedFiles(prev => prev.filter((_, i) => i !== index));
  };

  // --- SUBMISSION ---
  const handleSubmit = async (e?: React.FormEvent) => {
    if(e) e.preventDefault();
    if ((!prompt.trim() && attachedFiles.length === 0) || isProcessing) return;
    
    // Construct Prompt with Context
    let finalPrompt = prompt;
    if (attachedFiles.length > 0) {
      const contextString = attachedFiles.map(f => `--- FILE: ${f.name} ---\n${f.content}\n--- END FILE ---`).join('\n\n');
      finalPrompt = `CONTEXT FILES:\n${contextString}\n\nUSER REQUEST: ${prompt}`;
    }

    // Check API Key
    if (!hasAPIKey()) {
       const fullPrompt = constructMindMapPrompt(finalPrompt, [], 'en'); 
       setManualPromptString(fullPrompt);
       setIsManualMode(true);
       setPrompt('');
       setAttachedFiles([]);
       return;
    }

    setAiState(null);
    setIsModalOpen(true);
    
    const response = await onGenerate(finalPrompt);
    
    if (response) {
        setAiState(response);
        setPrompt(''); 
        setAttachedFiles([]);
    } else {
        setIsModalOpen(false); 
    }
  };

  const handleManualSuccess = async (rawData: any) => {
      try {
          if (!rawData.options || !Array.isArray(rawData.options) || rawData.options.length === 0) {
              throw new Error("JSON missing 'options' array.");
          }

          const selectedOption = rawData.options[0];
          const nodes = selectedOption.nodes.map((n: any) => ({
                id: n.id || generateId(),
                type: 'mindmap_node',
                label: n.label,
                position: { x: 0, y: 0 },
                width: 256,
                height: 100,
                handles: { top: 1, bottom: 1, left: 1, right: 1 },
                inputs: 0, outputs: 0,
                color: n.color || '#6366f1',
                data: { 
                    description: n.description || '',
                    shape: n.shape || 'standard',
                    imageUrl: undefined 
                }
          }));

          const edges = selectedOption.edges.map((e: any) => {
             const dir = e.direction || 'right';
             let sSide: any='right', tSide: any='left';
             switch(dir) {
                case 'right': sSide='right'; tSide='left'; break;
                case 'left': sSide='left'; tSide='right'; break;
                case 'top': sSide='top'; tSide='bottom'; break;
                case 'bottom': sSide='bottom'; tSide='top'; break;
             }
             return {
                id: generateId(),
                source: e.source,
                target: e.target,
                sourceHandle: 0, targetHandle: 0,
                sourceHandleSide: sSide, targetHandleSide: tSide
             };
          });

          const option: AIPlanOption = {
              label: selectedOption.label || "Manual Import",
              reasoning: selectedOption.reasoning || "Imported from external AI",
              nodes,
              edges
          };

          await onApplyOption(option);
          setIsManualMode(false);

      } catch (e) {
          console.error("Manual Parse Error", e);
          alert("Failed to parse manual input. Check JSON structure.");
      }
  };

  const handleApply = async () => {
      if (!aiState || aiState.options.length === 0) return;
      await onApplyOption(aiState.options[0]);
      setIsModalOpen(false);
      setAiState(null);
  };

  return (
    <>
      {isManualMode && (
        <AIManualBridge 
          promptToCopy={manualPromptString}
          onSuccess={handleManualSuccess}
          onClose={() => setIsManualMode(false)}
          t={t}
        />
      )}

      {isModalOpen && !isManualMode && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
           <div 
             className="absolute inset-0 bg-black/60 backdrop-blur-md animate-in fade-in duration-300"
             onClick={() => setIsModalOpen(false)}
           />

           <div className="relative w-full max-w-2xl bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-indigo-500/30 p-8 flex flex-col gap-6 animate-in zoom-in-95 fade-in duration-300 slide-in-from-bottom-4">
              
              <div className="flex items-start justify-between">
                 <div className="flex items-center gap-4">
                    <div className="p-3 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl text-white shadow-lg">
                       <BrainCircuit size={32} />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white">{t('ai_architect')}</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">One-Shot Generator</p>
                    </div>
                 </div>
                 <button onClick={() => setIsModalOpen(false)} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 transition-colors">
                    <X size={24} />
                 </button>
              </div>

              <div className="min-h-[200px] flex flex-col justify-center">
                 {isProcessing ? (
                     <div className="flex flex-col items-center justify-center py-8 gap-4 animate-in fade-in duration-500">
                         <div className="relative">
                            <div className="w-16 h-16 border-4 border-indigo-200 dark:border-indigo-900 rounded-full"></div>
                            <div className="absolute top-0 left-0 w-16 h-16 border-4 border-indigo-500 rounded-full border-t-transparent animate-spin"></div>
                            <Sparkles size={20} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-indigo-500 animate-pulse" />
                         </div>
                         <p className="text-lg font-medium text-gray-600 dark:text-gray-300 animate-pulse">
                            {t('ai_loading')}
                         </p>
                         <p className="text-sm text-gray-400">{t('ai_loading_sub')}</p>
                     </div>
                 ) : aiState && aiState.options.length > 0 ? (
                     <div className="flex flex-col gap-6 animate-in slide-in-from-right-4 fade-in duration-300">
                        <div className="bg-indigo-50 dark:bg-indigo-900/20 p-5 rounded-2xl border border-indigo-100 dark:border-indigo-900/50 flex gap-4">
                            <div className="mt-1 text-indigo-600 dark:text-indigo-400">
                                <Lightbulb size={24} />
                            </div>
                            <div>
                                <h4 className="text-sm font-bold text-indigo-900 dark:text-indigo-200 uppercase tracking-wide mb-1">
                                    {t('ai_blueprint')}
                                </h4>
                                <p className="text-gray-800 dark:text-gray-200 leading-relaxed text-base">
                                    {aiState.options[0].reasoning}
                                </p>
                                <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-2 font-medium">
                                    {aiState.question}
                                </p>
                            </div>
                        </div>
                        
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

                        <button
                          onClick={handleApply}
                          className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-lg shadow-lg shadow-indigo-500/30 flex items-center justify-center gap-3 transition-all transform hover:scale-[1.02] active:scale-95"
                        >
                           <CheckCircle2 size={24} />
                           {t('ai_apply')}
                        </button>
                     </div>
                 ) : (
                     <div className="text-center text-gray-500">
                        Unable to generate a plan. Please try a different topic.
                     </div>
                 )}
              </div>
           </div>
        </div>
      )}

      <div id="tour-ai" className="absolute bottom-10 left-1/2 -translate-x-1/2 z-[60] w-full max-w-xl px-4 pointer-events-none">
        <form onSubmit={handleSubmit} className="pointer-events-auto relative group">
          <div className="absolute -inset-0.5 bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 rounded-2xl opacity-75 group-hover:opacity-100 blur transition duration-500"></div>
          
          <div 
            className={`relative flex flex-col bg-white dark:bg-gray-900 rounded-2xl p-1 shadow-xl transition-all duration-300 
              ${isDragOver 
                ? 'ring-4 ring-indigo-400 dark:ring-indigo-600 scale-110 -translate-y-4 shadow-2xl bg-indigo-50 dark:bg-gray-800' 
                : ''
              }
            `}
            // We only need onDrop here to catch the actual file. 
            // Drag enter/leave/over are handled globally but we also keep them here to prevent defaults
            onDragOver={(e) => { e.preventDefault(); }}
            onDrop={handleDrop}
          >
            {/* DRAG OVER OVERLAY */}
            {isDragOver && (
                <div className="absolute inset-0 z-50 bg-indigo-50/90 dark:bg-gray-800/95 rounded-2xl flex flex-col items-center justify-center text-indigo-600 dark:text-indigo-400 animate-in fade-in duration-200 pointer-events-none backdrop-blur-sm border-2 border-dashed border-indigo-400">
                    <UploadCloud size={48} className="mb-2 animate-bounce" />
                    <p className="font-bold text-lg">{t('ai_drop_active')}</p>
                </div>
            )}

            {/* ATTACHED FILES CHIPS */}
            {attachedFiles.length > 0 && (
                <div className="flex flex-wrap gap-2 px-3 pt-3 pb-1">
                    {attachedFiles.map((file, idx) => (
                        <div key={idx} className="flex items-center gap-2 bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-2 py-1 rounded-lg text-xs font-medium text-gray-700 dark:text-gray-300 animate-in zoom-in duration-200">
                            <FileText size={12} className="text-blue-500" />
                            <span className="max-w-[120px] truncate">{file.name}</span>
                            <button 
                                type="button" 
                                onClick={() => removeFile(idx)}
                                className="p-0.5 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition-colors"
                            >
                                <X size={12} />
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {/* INPUT AREA */}
            <div className="flex items-end w-full px-2">
                <div className="pl-2 pr-2 pb-3 text-indigo-500">
                  {isProcessing && !isModalOpen ? <Loader2 size={24} className="animate-spin" /> : <Sparkles size={24} />}
                </div>
                
                <textarea
                  ref={textareaRef}
                  value={prompt} 
                  onChange={(e) => setPrompt(e.target.value)}
                  disabled={isProcessing} 
                  placeholder={isListening ? t('ai_listening') : t('ai_placeholder')}
                  rows={1}
                  onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSubmit();
                      }
                  }}
                  className="flex-1 bg-transparent border-none outline-none py-3 text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 font-medium resize-none max-h-[150px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-700 min-h-[44px]"
                />
                
                <div className="flex items-center pb-1.5 pl-1 gap-1">
                    <button type="button" onClick={toggleListening} className={`p-2 rounded-xl transition-all ${isListening ? 'bg-red-500 text-white animate-pulse' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'}`}>
                       {isListening ? <MicOff size={20} /> : <Mic size={20} />}
                    </button>
                    <button type="submit" onClick={(e) => handleSubmit(e)} disabled={(!prompt.trim() && attachedFiles.length === 0) || isProcessing} className="p-2.5 bg-gray-100 dark:bg-gray-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/30 text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-xl transition-all disabled:opacity-50">
                      <Send size={20} className={prompt.trim() || attachedFiles.length > 0 ? "translate-x-0.5" : ""} />
                    </button>
                </div>
            </div>
          </div>
        </form>
      </div>
    </>
  );
};