
import React, { useState, useEffect, useCallback } from 'react';
import { ChevronRight, ChevronLeft, Check } from 'lucide-react';
import { Language } from '../../i18n/locales';

export interface TourStep {
  id?: string;
  targetId: string;
  title: string;
  description: string;
  position?: 'top' | 'bottom' | 'left' | 'right' | 'left-fixed';
  waitForAction?: boolean;
  hideClose?: boolean;
  preventInteraction?: boolean; // New prop to block clicks
}

interface OnboardingTourProps {
  steps: TourStep[];
  currentStepIndex: number;
  onStepChange: (index: number) => void;
  onComplete: () => void;
  onSkip: () => void;
  isOpen: boolean;
  t: (key: any) => string;
  currentLanguage: Language;
  onLanguageChange: (lang: Language) => void;
}

export const OnboardingTour: React.FC<OnboardingTourProps> = ({ 
  steps, currentStepIndex, onStepChange, onComplete, onSkip, isOpen, t, currentLanguage, onLanguageChange 
}) => {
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

    if (step.targetId === 'canvas-area') {
      // Define a rect that covers the center of the screen, leaving margins for UI controls
      const marginX = 120; 
      const marginY = 100;
      const width = Math.max(100, window.innerWidth - (marginX * 2));
      const height = Math.max(100, window.innerHeight - (marginY * 2));
      
      setTargetRect({
        left: marginX,
        top: marginY,
        width: width,
        height: height,
        right: marginX + width,
        bottom: marginY + height
      } as DOMRect);
      return;
    }

    const element = document.getElementById(step.targetId);
    if (element) {
      const rect = element.getBoundingClientRect();
      // Ensure we have a valid rect before setting (avoid 0x0 if hidden/display:none)
      if (rect.width > 0 || rect.height > 0) {
          setTargetRect(rect);
          if (rect.top < 0 || rect.bottom > window.innerHeight) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
      }
    } else {
      // Fallback if element not found yet
      const x = window.innerWidth / 2;
      const y = window.innerHeight / 2;
      setTargetRect({ left: x, top: y, width: 0, height: 0, right: x, bottom: y } as DOMRect);
    }
  }, [step]);

  // Initial body overflow handling
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  // Window resize handler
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

  // Key navigation
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' && !step?.waitForAction) handleNext();
      if (e.key === 'ArrowLeft') handleBack();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, currentStepIndex, step]);

  // Active Target Tracking (ResizeObserver + Animation Frame Loop)
  useEffect(() => {
    if (!isOpen || !step) return;

    let element = document.getElementById(step.targetId);
    
    // Initial update
    updatePosition();

    const resizeObserver = new ResizeObserver(() => {
        updatePosition();
    });

    // If element exists, observe it
    if (element) {
        resizeObserver.observe(element);
    }

    // Polling mechanism to catch elements that mount late (like Dropdowns) or animate
    // We run a high-frequency loop for the first second to catch entrance animations
    let frames = 0;
    let frameId: number;
    
    const track = () => {
        // Try to find element if missed initially
        if (!element) {
            element = document.getElementById(step.targetId);
            if (element) resizeObserver.observe(element);
        }
        
        // Force update to track animations (transforms/height changes)
        if (element) updatePosition();

        frames++;
        if (frames < 60) { // Run for ~1s (60 frames)
            frameId = requestAnimationFrame(track);
        } else if (!element) {
            // Keep searching slowly if still not found
             frameId = requestAnimationFrame(track);
        }
    };
    
    frameId = requestAnimationFrame(track);

    return () => {
        resizeObserver.disconnect();
        cancelAnimationFrame(frameId);
    };
  }, [step, isOpen, updatePosition]);

  const handleNext = () => {
    if (currentStepIndex < steps.length - 1) {
      onStepChange(currentStepIndex + 1);
    } else {
      onComplete();
    }
  };

  const handleBack = () => {
    if (currentStepIndex > 0) {
      onStepChange(currentStepIndex - 1);
    }
  };

  if (!isOpen || !targetRect) return null;

  const padding = step.targetId === 'canvas-area' ? 0 : 10;
  const spotTop = targetRect.top - padding;
  const spotLeft = targetRect.left - padding;
  const spotWidth = targetRect.width + (padding * 2);
  const spotHeight = targetRect.height + (padding * 2);

  const popoverWidth = 320;
  const popoverHeight = step.id === 'language-selection' ? 260 : 200; 
  const margin = 20;

  let popLeft = 0;
  let popTop = 0;

  let pos = step.position;

  if (pos === 'left-fixed') {
      popLeft = 40;
      popTop = (windowSize.height / 2) - (popoverHeight / 2);
  } else {
      const fitsRight = spotLeft + spotWidth + margin + popoverWidth < windowSize.width;
      const fitsLeft = spotLeft - margin - popoverWidth > 0;
      const fitsBottom = spotTop + spotHeight + margin + popoverHeight < windowSize.height;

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
  }

  // Safety bounds
  if (popLeft + popoverWidth > windowSize.width) popLeft = windowSize.width - popoverWidth - 20;
  if (popLeft < 20) popLeft = 20;
  if (popTop < 20) popTop = 20;
  if (popTop + popoverHeight > windowSize.height) popTop = windowSize.height - popoverHeight - 20;

  const isLastStep = currentStepIndex === steps.length - 1;

  // SVG Mask Path
  const svgPath = `
    M 0 0
    H ${windowSize.width}
    V ${windowSize.height}
    H 0
    Z
    M ${spotLeft} ${spotTop}
    V ${spotTop + spotHeight}
    H ${spotLeft + spotWidth}
    V ${spotTop}
    Z
  `;

  return (
    <div className="fixed inset-0 z-[9000] pointer-events-none">
      
      {/* SVG Mask */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none">
        <path 
          d={svgPath} 
          fill="rgba(0,0,0,0.75)" 
          fillRule="evenodd"
          className="pointer-events-auto transition-all duration-300 ease-out"
        />
        {/* Animated Border */}
        <rect 
            x={spotLeft} y={spotTop} width={spotWidth} height={spotHeight}
            fill="none"
            stroke="#6366f1"
            strokeWidth="2"
            rx="8"
            className="transition-all duration-300 ease-out"
        />
      </svg>

      {/* Interaction Blocker - If step prevents interaction, render a blocker over the hole */}
      {step.preventInteraction && (
        <div 
            className="absolute pointer-events-auto cursor-not-allowed z-[9001]"
            style={{
                top: spotTop,
                left: spotLeft,
                width: spotWidth,
                height: spotHeight,
                borderRadius: '8px'
            }}
            onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
            }}
        />
      )}

      {/* Popover - z-[9010] ensures it is always above the mask (9000) and blockers (9001) */}
      <div 
        className="absolute pointer-events-auto transition-all duration-500 ease-out flex flex-col z-[9010]"
        style={{ top: popTop, left: popLeft, width: popoverWidth }}
      >
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden animate-in fade-in zoom-in-95 slide-in-from-bottom-2 duration-300">
           
           <div className="bg-indigo-500 px-4 py-3 flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-100 uppercase tracking-wider">
                Step {currentStepIndex + 1} of {steps.length}
              </span>
           </div>

           <div className="p-5">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">{step.title}</h3>
              <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed mb-4">{step.description}</p>

              {/* Language Selection Grid */}
              {step.id === 'language-selection' && (
                <div className="grid grid-cols-3 gap-2 mb-4">
                    {(['en', 'pt', 'es'] as const).map(lang => (
                        <button
                            key={lang}
                            onClick={() => {
                                onLanguageChange(lang);
                                handleNext();
                            }}
                            className="px-2 py-2 rounded-lg text-xs font-bold border-2 transition-all flex flex-col items-center gap-1 border-transparent bg-gray-100 dark:bg-gray-700 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-600 hover:scale-105"
                        >
                            <span className="text-lg">{lang === 'en' ? '🇺🇸' : lang === 'pt' ? '🇧🇷' : '🇪🇸'}</span>
                            {lang.toUpperCase()}
                        </button>
                    ))}
                </div>
              )}

              <div className="flex gap-1.5 mb-4 justify-center">
                 {steps.map((_, idx) => (
                    <div 
                      key={idx} 
                      className={`h-1.5 rounded-full transition-all duration-300 ${idx === currentStepIndex ? 'w-4 bg-indigo-500' : 'w-1.5 bg-gray-300 dark:bg-gray-600'}`}
                    />
                 ))}
              </div>

              {/* Footer */}
              <div className="flex justify-end items-center pt-2 border-t border-gray-100 dark:border-gray-700">
                 <div className="flex gap-2">
                    {currentStepIndex > 0 && (
                      <button onClick={handleBack} className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 text-sm font-medium flex items-center gap-1 transition-colors">
                        <ChevronLeft size={14} /> {t('tour_back')}
                      </button>
                    )}
                    
                    {!step.waitForAction && (
                        <button onClick={handleNext} className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold flex items-center gap-1.5 shadow-md shadow-indigo-500/20 transition-all transform active:scale-95">
                        {isLastStep ? <>{t('tour_finish')} <Check size={14} /></> : <>{t('tour_next')} <ChevronRight size={14} /></>}
                        </button>
                    )}
                 </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};
