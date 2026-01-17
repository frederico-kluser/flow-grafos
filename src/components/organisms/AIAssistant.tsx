
import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Send, Loader2, Mic, MicOff, BrainCircuit, X, Lightbulb, CheckCircle2, FileText, UploadCloud, FileJson, AlertTriangle, CreditCard, ExternalLink, RefreshCw } from 'lucide-react';
import { AIInteractiveResponse, AIPlanOption, AIModification, hasAPIKey, constructMindMapPrompt, removeKey } from '../../features/ai/gemini';
import { generateId } from '../../shared/utils/id-generator';
import { AIManualBridge } from './AIManualBridge';
import { APIKeyModal } from './APIKeyModal';
import { NodeData, EdgeData } from '../../features/graph/types';
import { AIGenerationError } from '../../hooks/useAIGeneration';

interface AIAssistantProps {
  onGenerate: (prompt: string) => Promise<AIInteractiveResponse | null>;
  isProcessing: boolean;
  onApplyOption: (option: AIPlanOption) => Promise<AIInteractiveResponse | null>;
  onApplyModifications?: (modifications: AIModification[]) => void;
  t: (key: any) => string;
  isGlowing?: boolean;
  onStopGlow?: () => void;
  // Context for Manual Prompt Construction
  nodes: NodeData[];
  currentLanguage: string;
  // Error handling
  generationError: AIGenerationError;
  onClearError: () => void;
}

interface AttachedFile {
  name: string;
  content: string;
}

const SpeechRecognition = typeof window !== 'undefined'
  ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
  : null;

// Helper to render floating particles
const FloatingEmojis = () => {
    const [emojis, setEmojis] = useState<{ id: number, char: string, left: number }[]>([]);
    
    useEffect(() => {
        const interval = setInterval(() => {
            const chars = ['✨', '🧠', '🚀', '💡', '🔥', '⚡'];
            const char = chars[Math.floor(Math.random() * chars.length)];
            const left = Math.random() * 100;
            const id = Date.now();
            
            setEmojis(prev => [...prev, { id, char, left }]);
            
            // Clean up old ones
            setTimeout(() => {
                setEmojis(prev => prev.filter(e => e.id !== id));
            }, 2000);
        }, 400); // New emoji every 400ms

        return () => clearInterval(interval);
    }, []);

    return (
        <div className="absolute inset-0 overflow-visible pointer-events-none">
            {emojis.map(e => (
                <div 
                    key={e.id}
                    className="absolute bottom-full text-2xl animate-float-up opacity-0"
                    style={{ 
                        left: `${e.left}%`,
                        animationName: 'floatUp',
                        animationDuration: '2s',
                        animationTimingFunction: 'ease-out'
                    }}
                >
                    {e.char}
                </div>
            ))}
            <style>
                {`
                    @keyframes floatUp {
                        0% { transform: translateY(10px); opacity: 0; }
                        20% { opacity: 1; }
                        100% { transform: translateY(-80px) rotate(20deg); opacity: 0; }
                    }
                `}
            </style>
        </div>
    );
};

export const AIAssistant: React.FC<AIAssistantProps> = ({
  onGenerate,
  isProcessing,
  onApplyOption,
  onApplyModifications,
  t,
  isGlowing,
  onStopGlow,
  nodes,
  currentLanguage,
  generationError,
  onClearError
}) => {
  const [prompt, setPrompt] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [aiState, setAiState] = useState<AIInteractiveResponse | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // File Context State
  const [attachedFiles, setAttachedFiles] = useState<AttachedFile[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  
  // Manual Mode & Key Modal State
  const [isManualMode, setIsManualMode] = useState(false);
  const [isKeyModalOpen, setIsKeyModalOpen] = useState(false);
  const [manualPromptString, setManualPromptString] = useState('');

  const recognitionRef = useRef<any>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const dragCounter = useRef(0); 

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const newHeight = Math.min(textareaRef.current.scrollHeight, 150); 
      textareaRef.current.style.height = `${newHeight}px`;
    }
  }, [prompt]);

  useEffect(() => {
    const handleWindowDragEnter = (e: DragEvent) => {
      e.preventDefault(); e.stopPropagation(); dragCounter.current += 1;
      if (e.dataTransfer && e.dataTransfer.types.indexOf('Files') > -1) setIsDragOver(true);
    };
    const handleWindowDragLeave = (e: DragEvent) => {
      e.preventDefault(); e.stopPropagation(); dragCounter.current -= 1;
      if (dragCounter.current === 0) setIsDragOver(false);
    };
    const handleWindowDragOver = (e: DragEvent) => { e.preventDefault(); e.stopPropagation(); };
    const handleWindowDrop = (e: DragEvent) => {
      e.preventDefault(); e.stopPropagation(); dragCounter.current = 0; setIsDragOver(false);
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
    if (!SpeechRecognition) return;

    // Stop any existing recognition before creating a new one
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // Ignore errors when stopping
      }
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = currentLanguage === 'pt' ? 'pt-BR' : currentLanguage === 'es' ? 'es-ES' : 'en-US';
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

    // Cleanup function to stop recognition when component unmounts or language changes
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          // Ignore errors when stopping
        }
      }
    };
  }, [currentLanguage]);

  const toggleListening = () => {
    if (!recognitionRef.current) { alert("Voice not supported."); return; }
    if (isListening) recognitionRef.current.stop();
    else { recognitionRef.current.start(); setIsListening(true); }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation(); setIsDragOver(false); dragCounter.current = 0;
    const files = (Array.from(e.dataTransfer.files) as File[]).filter(
      file => file.name.endsWith('.md') || file.name.endsWith('.txt') || file.type === 'text/markdown' || file.type === 'text/plain'
    );
    if (files.length === 0) return;
    const newAttachments: AttachedFile[] = [];
    for (const file of files) {
      try {
        const text = await file.text();
        newAttachments.push({ name: file.name, content: text });
      } catch (err) { console.error("Failed to read file", file.name, err); }
    }
    setAttachedFiles(prev => [...prev, ...newAttachments]);
  };

  const removeFile = (index: number) => setAttachedFiles(prev => prev.filter((_, i) => i !== index));

  const preparePrompt = () => {
    let finalPrompt = prompt;
    if (attachedFiles.length > 0) {
      const contextString = attachedFiles.map(f => `--- FILE: ${f.name} ---\n${f.content}\n--- END FILE ---`).join('\n\n');
      finalPrompt = `CONTEXT FILES:\n${contextString}\n\nUSER REQUEST: ${prompt}`;
    }
    return finalPrompt;
  };

  const triggerGeneration = async (finalPrompt: string) => {
    setAiState(null);
    const response = await onGenerate(finalPrompt);
    if (response) {
        // Check if this is a modification response
        if (response.isModification && response.modifications && onApplyModifications) {
            // Apply modifications directly without showing preview modal
            onApplyModifications(response.modifications);
            setPrompt('');
            setAttachedFiles([]);
            // Don't open modal for modifications
        } else {
            // Normal generation - show preview modal
            setIsModalOpen(true);
            setAiState(response);
            setPrompt('');
            setAttachedFiles([]);
        }
    } else {
        setIsModalOpen(false);
    }
  };

  // Triggered by the JSON button or when no API key is found
  const openManualMode = () => {
    // 1. Construct the sophisticated prompt locally using the same logic as the API
    const userPrompt = preparePrompt();
    const finalUserGoal = userPrompt.trim() || "Create a comprehensive mind map structure";
    const fullPrompt = constructMindMapPrompt(finalUserGoal, nodes, currentLanguage); 
    
    setManualPromptString(fullPrompt);
    setIsManualMode(true);
    setIsKeyModalOpen(false);
    
    // Optional: We could clear the prompt here, but keeping it might be nice if the user cancels
    // setPrompt(''); 
    // setAttachedFiles([]);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if(e) e.preventDefault();
    if ((!prompt.trim() && attachedFiles.length === 0) || isProcessing) return;
    
    // Stop glow if active (Tutorial interaction)
    if (isGlowing && onStopGlow) onStopGlow();

    // CHECK: If user has NO API Key, go straight to Manual Bridge (Free Mode)
    // CRITICAL: Do this BEFORE setting any loading state so it feels instant
    if (!hasAPIKey()) {
       openManualMode();
       return;
    }

    // Otherwise, try automatic generation
    await triggerGeneration(preparePrompt());
  };

  const handleKeySuccess = async () => {
      setIsKeyModalOpen(false);
      await triggerGeneration(preparePrompt());
  };

  const handleManualSuccess = async (rawData: any) => {
      try {
          if (!rawData.options || !Array.isArray(rawData.options) || rawData.options.length === 0) throw new Error("JSON missing 'options' array.");
          const selectedOption = rawData.options[0];
          const nodes = selectedOption.nodes.map((n: any) => ({
                id: n.id || generateId(), type: 'mindmap_node', label: n.label, position: { x: 0, y: 0 },
                width: 256, height: 100, handles: { top: 1, bottom: 1, left: 1, right: 1 }, inputs: 0, outputs: 0,
                color: n.color || '#6366f1', data: { description: n.description || '', shape: n.shape || 'standard', imageUrl: undefined }
          }));
          const edges = selectedOption.edges.map((e: any) => {
             const dir = e.direction || 'right';
             let sSide: any='right', tSide: any='left';
             switch(dir) { case 'right': sSide='right'; tSide='left'; break; case 'left': sSide='left'; tSide='right'; break; case 'top': sSide='top'; tSide='bottom'; break; case 'bottom': sSide='bottom'; tSide='top'; break; }
             return { id: generateId(), source: e.source, target: e.target, sourceHandle: 0, targetHandle: 0, sourceHandleSide: sSide, targetHandleSide: tSide };
          });
          await onApplyOption({ label: selectedOption.label || "Manual Import", reasoning: selectedOption.reasoning || "Imported from external AI", nodes, edges });
          setIsManualMode(false);
          setPrompt('');
          setAttachedFiles([]);
      } catch (e) { console.error("Manual Parse Error", e); alert("Failed to parse manual input. Check JSON structure."); }
  };

  const handleApply = async () => {
      if (!aiState || aiState.options.length === 0) return;
      await onApplyOption(aiState.options[0]);
      setIsModalOpen(false); setAiState(null);
  };

  return (
    <>
      {isKeyModalOpen && <APIKeyModal onSuccess={handleKeySuccess} onManualMode={openManualMode} onClose={() => setIsKeyModalOpen(false)} t={t} />}
      {isManualMode && <AIManualBridge promptToCopy={manualPromptString} onSuccess={handleManualSuccess} onClose={() => setIsManualMode(false)} t={t} />}

      {/* Billing Error Modal - The Fun One */}
      {generationError === 'billing' && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-md animate-in fade-in duration-300" onClick={onClearError} />
          <div className="relative w-full max-w-lg bg-white/95 dark:bg-[#282a36]/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-[#ff5555]/30 p-8 flex flex-col gap-6 animate-in zoom-in-95 fade-in duration-300 slide-in-from-bottom-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-gradient-to-br from-[#ff5555] to-[#ff79c6] rounded-2xl text-white shadow-lg animate-pulse">
                  <CreditCard size={32} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-[#f8f8f2]">Oops! Sua Key Expirou</h3>
                  <p className="text-sm text-gray-500 dark:text-[#6272a4]">Houston, we have a billing problem</p>
                </div>
              </div>
              <button onClick={onClearError} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-[#44475a] text-gray-400 dark:text-[#6272a4] transition-colors">
                <X size={24} />
              </button>
            </div>

            <div className="flex flex-col gap-4">
              <div className="bg-[#ff5555]/10 p-5 rounded-2xl border border-[#ff5555]/30">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="text-[#ff5555] mt-0.5 flex-shrink-0" size={20} />
                  <div className="space-y-2">
                    <p className="text-gray-800 dark:text-[#f8f8f2] leading-relaxed">
                      Parece que sua API Key do Gemini decidiu tirar ferias! Ela pode ter:
                    </p>
                    <ul className="text-sm text-gray-600 dark:text-[#f8f8f2]/80 list-disc list-inside space-y-1">
                      <li>Excedido a cota gratuita (muito popular essa AI, ne?)</li>
                      <li>Expirado como leite fora da geladeira</li>
                      <li>Problemas de billing (o Google quer uns trocados)</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="bg-[#50fa7b]/10 p-5 rounded-2xl border border-[#50fa7b]/30">
                <h4 className="text-sm font-bold text-[#50fa7b] uppercase tracking-wide mb-3 flex items-center gap-2">
                  <Sparkles size={16} />
                  Como Resolver (e facil!)
                </h4>
                <ol className="text-sm text-gray-700 dark:text-[#f8f8f2]/90 space-y-2 list-decimal list-inside">
                  <li>Acesse o <strong>Google AI Studio</strong> (link abaixo)</li>
                  <li>Faca login com sua conta Google</li>
                  <li>Clique em <strong>"Get API Key"</strong> ou <strong>"Create API Key"</strong></li>
                  <li>Copie a nova key e cole aqui no app</li>
                  <li>Pronto! Voce tem mais 1500 requests/dia de graca!</li>
                </ol>
              </div>

              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-4 bg-gradient-to-r from-[#4285f4] to-[#34a853] hover:from-[#3b78e7] hover:to-[#2d9649] text-white rounded-xl font-bold text-lg shadow-lg flex items-center justify-center gap-3 transition-all transform hover:scale-[1.02] active:scale-95"
              >
                <ExternalLink size={20} />
                Ir para Google AI Studio
              </a>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    removeKey();
                    onClearError();
                    setIsKeyModalOpen(true);
                  }}
                  className="flex-1 py-3 bg-gray-100 dark:bg-[#44475a] hover:bg-gray-200 dark:hover:bg-[#6272a4] text-gray-700 dark:text-[#f8f8f2] rounded-xl font-medium flex items-center justify-center gap-2 transition-all"
                >
                  <RefreshCw size={18} />
                  Trocar API Key
                </button>
                <button
                  onClick={() => {
                    onClearError();
                    openManualMode();
                  }}
                  className="flex-1 py-3 bg-[#bd93f9]/20 hover:bg-[#bd93f9]/30 text-[#bd93f9] rounded-xl font-medium flex items-center justify-center gap-2 transition-all"
                >
                  <FileJson size={18} />
                  Usar Modo Manual
                </button>
              </div>

              <p className="text-xs text-center text-gray-400 dark:text-[#6272a4]">
                Dica: O tier gratuito do Gemini oferece 1500 requests/dia. Se precisar de mais, considere o plano pago.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Result Preview Modal */}
      {isModalOpen && !isManualMode && !isKeyModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
           <div className="absolute inset-0 bg-black/60 backdrop-blur-md animate-in fade-in duration-300" onClick={() => setIsModalOpen(false)} />
           <div className="relative w-full max-w-2xl bg-white/95 dark:bg-[#282a36]/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-[#bd93f9]/30 p-8 flex flex-col gap-6 animate-in zoom-in-95 fade-in duration-300 slide-in-from-bottom-4">
              <div className="flex items-start justify-between">
                 <div className="flex items-center gap-4">
                    <div className="p-3 bg-[#bd93f9] rounded-2xl text-white shadow-lg">
                       <BrainCircuit size={32} />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-gray-900 dark:text-[#f8f8f2]">{t('ai_architect')}</h3>
                        <p className="text-sm text-gray-500 dark:text-[#6272a4]">One-Shot Generator</p>
                    </div>
                 </div>
                 <button onClick={() => setIsModalOpen(false)} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-[#44475a] text-gray-400 dark:text-[#6272a4] transition-colors"><X size={24} /></button>
              </div>

              <div className="min-h-[200px] flex flex-col justify-center">
                 {isProcessing ? (
                     <div className="flex flex-col items-center justify-center py-8 gap-4 animate-in fade-in duration-500">
                         <div className="relative">
                            <div className="w-16 h-16 border-4 border-[#bd93f9]/20 rounded-full"></div>
                            <div className="absolute top-0 left-0 w-16 h-16 border-4 border-[#bd93f9] rounded-full border-t-transparent animate-spin"></div>
                            <Sparkles size={20} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[#bd93f9] animate-pulse" />
                         </div>
                         <p className="text-lg font-medium text-gray-600 dark:text-[#f8f8f2] animate-pulse">{t('ai_loading')}</p>
                         <p className="text-sm text-gray-400">{t('ai_loading_sub')}</p>
                     </div>
                 ) : aiState && aiState.options.length > 0 ? (
                     <div className="flex flex-col gap-6 animate-in slide-in-from-right-4 fade-in duration-300">
                        <div className="bg-[#bd93f9]/10 p-5 rounded-2xl border border-[#bd93f9]/30 flex gap-4">
                            <div className="mt-1 text-[#bd93f9]"><Lightbulb size={24} /></div>
                            <div>
                                <h4 className="text-sm font-bold text-[#bd93f9] uppercase tracking-wide mb-1">{t('ai_blueprint')}</h4>
                                <p className="text-gray-800 dark:text-[#f8f8f2] leading-relaxed text-base">{aiState.options[0].reasoning}</p>
                                <p className="text-xs text-[#bd93f9] mt-2 font-medium">{aiState.question}</p>
                            </div>
                        </div>
                         <div className="flex items-center gap-6 px-4 py-2 bg-gray-50 dark:bg-[#44475a]/30 rounded-xl">
                             <div className="flex flex-col">
                                 <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">New Nodes</span>
                                 <span className="text-xl font-bold text-gray-900 dark:text-[#f8f8f2]">{aiState.options[0].nodes.length}</span>
                             </div>
                             <div className="h-8 w-px bg-gray-200 dark:bg-[#6272a4]"></div>
                             <div className="flex flex-col">
                                 <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Structure</span>
                                 <span className="text-xl font-bold text-gray-900 dark:text-[#f8f8f2] capitalize">{aiState.options[0].nodes.length > 5 ? 'Complex' : 'Focused'}</span>
                             </div>
                         </div>
                        <button onClick={handleApply} className="w-full py-4 bg-[#bd93f9] hover:bg-[#a77bf3] text-white rounded-xl font-bold text-lg shadow-lg flex items-center justify-center gap-3 transition-all transform hover:scale-[1.02] active:scale-95">
                           <CheckCircle2 size={24} />{t('ai_apply')}
                        </button>
                     </div>
                 ) : (
                     <div className="text-center text-gray-500">Unable to generate a plan. Please try a different topic.</div>
                 )}
              </div>
           </div>
        </div>
      )}

      {/* AI Input Bar (Bottom) */}
      <div id="tour-ai" className="absolute bottom-10 left-1/2 -translate-x-1/2 z-[60] w-full max-w-xl px-4 pointer-events-none">
        <form onSubmit={handleSubmit} className="pointer-events-auto relative group">
          {/* Effects: Neon Glow if active in tutorial or special state */}
          {isGlowing && (
             <div className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 animate-pulse blur-lg opacity-70"></div>
          )}
          
          <div className="absolute -inset-0.5 bg-[#bd93f9] rounded-2xl opacity-75 group-hover:opacity-100 blur transition duration-500"></div>
          
          <div 
            className={`relative flex flex-col bg-white dark:bg-[#282a36] rounded-2xl p-1 shadow-xl transition-all duration-300 ${isDragOver ? 'ring-4 ring-[#bd93f9] scale-110 -translate-y-4 shadow-2xl bg-[#bd93f9]/10' : ''} ${isGlowing ? 'ring-2 ring-white dark:ring-white scale-105 shadow-[0_0_40px_rgba(189,147,249,0.5)]' : ''}`} 
            onDragOver={(e) => { e.preventDefault(); }} 
            onDrop={handleDrop}
            onClick={() => { if(isGlowing && onStopGlow) onStopGlow(); }}
          >
            
            {isGlowing && <FloatingEmojis />}

            {isDragOver && (
                <div className="absolute inset-0 z-50 bg-[#bd93f9]/10 dark:bg-[#282a36]/95 rounded-2xl flex flex-col items-center justify-center text-[#bd93f9] animate-in fade-in duration-200 pointer-events-none backdrop-blur-sm border-2 border-dashed border-[#bd93f9]">
                    <UploadCloud size={48} className="mb-2 animate-bounce" />
                    <p className="font-bold text-lg">{t('ai_drop_active')}</p>
                </div>
            )}

            {attachedFiles.length > 0 && (
                <div className="flex flex-wrap gap-2 px-3 pt-3 pb-1">
                    {attachedFiles.map((file, idx) => (
                        <div key={idx} className="flex items-center gap-2 bg-gray-100 dark:bg-[#44475a] border border-gray-200 dark:border-[#6272a4] px-2 py-1 rounded-lg text-xs font-medium text-gray-700 dark:text-[#f8f8f2] animate-in zoom-in duration-200">
                            <FileText size={12} className="text-[#bd93f9]" />
                            <span className="max-w-[120px] truncate">{file.name}</span>
                            <button type="button" onClick={() => removeFile(idx)} className="p-0.5 hover:bg-gray-200 dark:hover:bg-[#6272a4] rounded-full transition-colors"><X size={12} /></button>
                        </div>
                    ))}
                </div>
            )}

            <div className="flex items-end w-full px-2">
                {/* Manual Mode Trigger / Icon */}
                <div className="pl-2 pr-2 pb-3 text-[#bd93f9]">
                  {isProcessing && !isModalOpen ? (
                      <Loader2 size={24} className="animate-spin" />
                  ) : (
                      <button 
                        type="button" 
                        onClick={openManualMode} 
                        className="hover:bg-[#bd93f9]/10 rounded-lg p-1 transition-colors group/json"
                        title="Manual JSON Bridge (Use External AI)"
                      >
                        <FileJson size={24} className="transition-transform group-hover/json:scale-110" />
                      </button>
                  )}
                </div>
                
                <textarea 
                    ref={textareaRef} 
                    value={prompt} 
                    onChange={(e) => setPrompt(e.target.value)} 
                    disabled={isProcessing} 
                    placeholder={isListening ? t('ai_listening') : t('ai_placeholder')} 
                    rows={1} 
                    onFocus={() => { if(isGlowing && onStopGlow) onStopGlow(); }}
                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(); }}} 
                    className="flex-1 bg-transparent border-none outline-none py-3 text-gray-800 dark:text-[#f8f8f2] placeholder-gray-400 dark:placeholder-[#6272a4] font-medium resize-none max-h-[150px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-[#44475a] min-h-[44px]" 
                />
                
                <div className="flex items-center pb-1.5 pl-1 gap-1">
                    <button type="button" onClick={toggleListening} className={`p-2 rounded-xl transition-all ${isListening ? 'bg-[#ff5555] text-white animate-pulse' : 'text-gray-400 hover:text-gray-600 dark:hover:text-[#f8f8f2]'}`}>
                       {isListening ? <MicOff size={20} /> : <Mic size={20} />}
                    </button>
                    <button type="submit" onClick={(e) => handleSubmit(e)} disabled={(!prompt.trim() && attachedFiles.length === 0) || isProcessing} className="p-2.5 bg-gray-100 dark:bg-[#44475a] hover:bg-[#bd93f9]/20 text-gray-500 dark:text-[#f8f8f2] hover:text-[#bd93f9] rounded-xl transition-all disabled:opacity-50">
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
