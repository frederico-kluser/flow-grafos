import React, { useState, useEffect, useRef, useCallback } from 'react';
import { X, ChevronRight, ChevronLeft, Check, Globe } from 'lucide-react';
import { Language } from '../../i18n/locales';

export interface TourStep {
  targetId: string;
  title: string;
  description: string;
  position?: 'top' | 'bottom' | 'left' | 'right';
}

interface OnboardingTourProps {
  steps: TourStep[];
  onComplete: () => void;
  onSkip: () => void;
  isOpen: boolean;
  t: (key: any) => string;
  currentLanguage: Language;
  onLanguageChange: (lang: Language) => void;
}

export const OnboardingTour: React.FC<OnboardingTourProps> = ({ 
  steps, onComplete, onSkip, isOpen, t, currentLanguage, onLanguageChange 
}) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [windowSize, setWindowSize] = useState({ width: window.innerWidth, height: window.innerHeight });
  
  const step = steps[currentStepIndex];

  const updatePosition = useCallback(() => {
    if (!step) return;

    if (step.targetId === 'center') {
      const w = 0;
      const h = 0;
      const x = window.innerWidth / 2;
      const y = window.innerHeight / 2;
      setTargetRect({ left: x, top: y, width: w, height: h, right: x, bottom: y } as DOMRect);
      return;
    }

    const element = document.getElementById(step.targetId);
    if (element) {
      const rect = element.getBoundingClientRect();
      setTargetRect(rect);
      if (rect.top < 0 || rect.bottom > window.innerHeight) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } else {
      console.warn(`Tour target #${step.targetId} not found.`);
      setTargetRect({ left: window.innerWidth/2, top: window.innerHeight/2, width: 0, height: 0, right: 0, bottom: 0 } as DOMRect);
    }
  }, [step]);

  useEffect(() => {
    if (isOpen) {
      updatePosition();
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [currentStepIndex, isOpen, updatePosition]);

  useEffect(() => {
    const handleResize = () => {
      setWindowSize({ width: window.innerWidth, height: window.innerHeight });
      updatePosition();
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', updatePosition);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', updatePosition);
    };
  }, [updatePosition]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handleBack();
      if (e.key === 'Escape') onSkip();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, currentStepIndex]);

  const handleNext = () => {
    if (currentStepIndex < steps.length - 1) {
      setCurrentStepIndex(prev => prev + 1);
    } else {
      onComplete();
    }
  };

  const handleBack = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(prev => prev - 1);
    }
  };

  const toggleLanguage = () => {
    const langs: Language[] = ['en', 'pt', 'es'];
    const nextIndex = (langs.indexOf(currentLanguage) + 1) % langs.length;
    onLanguageChange(langs[nextIndex]);
  };

  if (!isOpen || !targetRect) return null;

  const padding = 10;
  const spotTop = targetRect.top - padding;
  const spotLeft = targetRect.left - padding;
  const spotWidth = targetRect.width + (padding * 2);
  const spotHeight = targetRect.height + (padding * 2);

  const popoverWidth = 320;
  const popoverHeight = 200; 
  const margin = 20;

  let popLeft = 0;
  let popTop = 0;

  const fitsRight = spotLeft + spotWidth + margin + popoverWidth < windowSize.width;
  const fitsLeft = spotLeft - margin - popoverWidth > 0;
  const fitsBottom = spotTop + spotHeight + margin + popoverHeight < windowSize.height;

  let pos = step.position;
  if (!pos) {
      if (fitsRight) pos = 'right';
      else if (fitsBottom) pos = 'bottom';
      else if (fitsLeft) pos = 'left';
      else pos = 'top';
  }

  if (step.targetId === 'center') {
      popLeft = (windowSize.width / 2) - (popoverWidth / 2);
      popTop = (windowSize.height / 2) - (popoverHeight / 2);
  } else {
      switch (pos) {
        case 'right': popLeft = spotLeft + spotWidth + margin; popTop = spotTop; break;
        case 'left': popLeft = spotLeft - margin - popoverWidth; popTop = spotTop; break;
        case 'bottom': popLeft = spotLeft; popTop = spotTop + spotHeight + margin; break;
        case 'top': popLeft = spotLeft; popTop = spotTop - margin - 200; break;
      }
  }

  if (popLeft + popoverWidth > windowSize.width) popLeft = windowSize.width - popoverWidth - 20;
  if (popLeft < 20) popLeft = 20;
  if (popTop < 20) popTop = 20;
  if (popTop + popoverHeight > windowSize.height) popTop = windowSize.height - popoverHeight - 20;

  const isLastStep = currentStepIndex === steps.length - 1;

  return (
    <div className="fixed inset-0 z-[9000] pointer-events-none">
      
      {/* Spotlight Mask */}
      <div 
        className="absolute transition-all duration-500 ease-in-out border-2 border-indigo-500 rounded-lg shadow-[0_0_0_9999px_rgba(0,0,0,0.7)] animate-pulse"
        style={{ top: spotTop, left: spotLeft, width: spotWidth, height: spotHeight }}
      />

      {/* Popover */}
      <div 
        className="absolute pointer-events-auto transition-all duration-500 ease-out flex flex-col"
        style={{ top: popTop, left: popLeft, width: popoverWidth }}
      >
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden animate-in fade-in zoom-in-95 slide-in-from-bottom-2 duration-300">
           
           <div className="bg-indigo-500 px-4 py-3 flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-100 uppercase tracking-wider">
                Step {currentStepIndex + 1} of {steps.length}
              </span>
              <div className="flex items-center gap-2">
                  <button 
                    onClick={toggleLanguage}
                    className="flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-700 text-[10px] font-bold text-white transition-colors uppercase"
                    title="Change Language"
                  >
                    <Globe size={10} /> {currentLanguage}
                  </button>
                  <button onClick={onSkip} className="text-indigo-200 hover:text-white transition-colors">
                    <X size={16} />
                  </button>
              </div>
           </div>

           <div className="p-5">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">{step.title}</h3>
              <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed mb-4">{step.description}</p>

              <div className="flex gap-1.5 mb-4 justify-center">
                 {steps.map((_, idx) => (
                    <div 
                      key={idx} 
                      className={`h-1.5 rounded-full transition-all duration-300 ${idx === currentStepIndex ? 'w-4 bg-indigo-500' : 'w-1.5 bg-gray-300 dark:bg-gray-600'}`}
                    />
                 ))}
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-gray-100 dark:border-gray-700">
                 <button onClick={onSkip} className="text-xs font-semibold text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors px-2 py-1">
                   {t('tour_skip')}
                 </button>
                 
                 <div className="flex gap-2">
                    {currentStepIndex > 0 && (
                      <button onClick={handleBack} className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 text-sm font-medium flex items-center gap-1 transition-colors">
                        <ChevronLeft size={14} /> {t('tour_back')}
                      </button>
                    )}
                    
                    <button onClick={handleNext} className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold flex items-center gap-1.5 shadow-md shadow-indigo-500/20 transition-all transform active:scale-95">
                      {isLastStep ? <>{t('tour_finish')} <Check size={14} /></> : <>{t('tour_next')} <ChevronRight size={14} /></>}
                    </button>
                 </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};