import React, { useRef, useState, useEffect } from 'react';
import { Upload, Download, RefreshCcw, X, Globe, Headphones, Music, Palette, PaintBucket } from 'lucide-react';
import { Language } from '../../i18n/locales';
import { ThemeName } from '../../hooks/useTheme';
import { THEMES } from '../../features/graph/config/themes';

interface SettingsPanelProps {
  currentTheme: ThemeName;
  changeTheme: (theme: ThemeName) => void;
  showLofi: boolean;
  toggleLofi: () => void;
  onUpload: (file: File) => void;
  onDownload: () => void;
  onClose: () => void;
  currentLanguage: Language;
  onLanguageChange: (lang: Language) => void;
  t: (key: any) => string;
  // Added props for custom background color
  currentBgColor?: string | null | undefined;
  onBgColorChange?: (color: string | null) => void;
}

const CUSTOM_BG_PRESETS = [
  { name: 'Default', value: null },
  { name: 'White', value: '#ffffff' },
  { name: 'Paper', value: '#fdfbf7' },
  { name: 'Graph', value: '#f0f4f8' },
  { name: 'Dark', value: '#0f172a' },
  { name: 'Black', value: '#000000' },
];

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  currentTheme, changeTheme, showLofi, toggleLofi, onUpload, onDownload, onClose,
  currentLanguage, onLanguageChange, t, currentBgColor, onBgColorChange
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // --- PRANK STATE ---
  const [prankCount, setPrankCount] = useState(0);
  const [lightBtnStyle, setLightBtnStyle] = useState<React.CSSProperties>({});
  const PRANK_KEY = 'light_mode_prank_completed';

  useEffect(() => {
    // Check if user already beat the game
    const isDone = localStorage.getItem(PRANK_KEY);
    if (isDone) setPrankCount(999);
  }, []);

  const handleLightBtnHover = () => {
    // If logic already completed, do nothing
    if (prankCount >= 3) return;

    const nextCount = prankCount + 1;
    setPrankCount(nextCount);

    if (nextCount < 3) {
        // Runs away! (Attempts 1 and 2)
        // Move to random place on SCREEN (fixed positioning)
        const btnWidth = 120; // Approx
        const btnHeight = 80;
        
        // Safety margins
        const maxLeft = window.innerWidth - btnWidth - 20;
        const maxTop = window.innerHeight - btnHeight - 20;
        
        const randomLeft = Math.max(20, Math.random() * maxLeft);
        const randomTop = Math.max(20, Math.random() * maxTop);
        
        setLightBtnStyle({
            position: 'fixed',
            left: `${randomLeft}px`,
            top: `${randomTop}px`,
            width: '120px', // Maintain width
            zIndex: 9999, // On top of everything including modal
            transition: 'all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)', // Bouncy transition
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)' // Shadow to show it floating
        });
    } else {
        // Give up (Attempt 3)
        setLightBtnStyle({ transform: 'none', transition: 'all 0.3s ease' });
        localStorage.setItem(PRANK_KEY, 'true');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) { onUpload(file); onClose(); }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 animate-in fade-in duration-300" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-surface rounded-2xl shadow-2xl border border-border overflow-hidden animate-in zoom-in-95 fade-in duration-200 slide-in-from-bottom-4" onClick={(e) => e.stopPropagation()}>
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-border bg-surface flex items-center justify-between">
          <h3 className="text-lg font-bold text-primary">{t('settings_title')}</h3>
          <button onClick={onClose} className="p-1 rounded-full text-secondary hover:text-primary hover:bg-surface-hover transition-colors"><X size={20} /></button>
        </div>

        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto scrollbar-thin scrollbar-thumb-border">
          
          {/* THEME EXCHANGE SECTION */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-secondary uppercase tracking-wider flex items-center gap-2">
                <Palette size={14} /> Theme Exchange
            </h4>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {THEMES.map((theme) => {
                    const isLight = theme.id === 'light';
                    const isSelected = currentTheme === theme.id;
                    
                    return (
                        <button
                            key={theme.id}
                            onClick={() => changeTheme(theme.id)}
                            onMouseEnter={isLight ? handleLightBtnHover : undefined}
                            style={isLight ? lightBtnStyle : undefined}
                            className={`relative p-2 rounded-xl border-2 transition-all duration-200 flex flex-col gap-2 group overflow-hidden ${
                                isSelected 
                                ? 'border-accent bg-surface-hover shadow-lg scale-[1.02]' 
                                : 'border-border bg-canvas hover:border-secondary hover:scale-[1.02]'
                            }`}
                        >
                            {/* Sunglasses Emoji Background for Light Mode */}
                            {isLight && isSelected && (
                                <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none">
                                    <span className="text-6xl transform -rotate-12 select-none">😎</span>
                                </div>
                            )}

                            <div className="flex gap-1 z-10 relative">
                                {theme.colors.map((c, i) => (
                                    <div key={i} className="w-4 h-4 rounded-full shadow-sm" style={{ backgroundColor: c }} />
                                ))}
                            </div>
                            <span className={`text-xs font-bold text-left z-10 relative ${isSelected ? 'text-accent' : 'text-secondary group-hover:text-primary'}`}>
                                {theme.name}
                            </span>
                            {isSelected && (
                                <div className="absolute top-2 right-2 text-accent z-10">
                                    <RefreshCcw size={12} />
                                </div>
                            )}
                        </button>
                    );
                })}
            </div>
          </div>

          <div className="h-px bg-border" />
          
          {/* CUSTOM CANVAS COLOR SECTION */}
          {onBgColorChange && (
            <div className="space-y-4">
                <h4 className="text-xs font-bold text-secondary uppercase tracking-wider flex items-center gap-2">
                    <PaintBucket size={14} /> Canvas Background Override
                </h4>
                <div className="flex flex-wrap gap-3">
                    {CUSTOM_BG_PRESETS.map((preset) => (
                        <button
                            key={preset.name}
                            onClick={() => onBgColorChange(preset.value)}
                            title={preset.name}
                            className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all ${
                                (currentBgColor === preset.value) || (!currentBgColor && preset.value === null)
                                ? 'border-accent scale-110 shadow-sm'
                                : 'border-border hover:scale-105'
                            }`}
                            style={{ backgroundColor: preset.value || 'transparent' }}
                        >
                            {preset.value === null && <X size={12} className="text-secondary" />}
                        </button>
                    ))}
                    <input 
                        type="color" 
                        value={currentBgColor || '#ffffff'} 
                        onChange={(e) => onBgColorChange(e.target.value)}
                        className="w-8 h-8 rounded-full cursor-pointer border-0 p-0 overflow-hidden"
                        title="Custom Color"
                    />
                </div>
            </div>
          )}

          <div className="h-px bg-border" />

          {/* Lo-Fi & Language */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-secondary uppercase tracking-wider">{t('settings_appearance')}</h4>

            {/* Lo-Fi Mode Toggle */}
            <button onClick={toggleLofi} className="w-full flex items-center justify-between p-3 rounded-xl border border-border bg-canvas hover:border-accent transition-all group">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-surface shadow-sm text-secondary group-hover:text-accent transition-colors">
                    {showLofi ? <Headphones size={18} /> : <Music size={18} />}
                </div>
                <div className="text-left">
                    <span className="block text-sm font-semibold text-primary">{t('lofi_title')}</span>
                    <span className="text-xs text-secondary">Background Video & Audio</span>
                </div>
              </div>
              <div className={`w-10 h-6 rounded-full relative transition-colors ${showLofi ? 'bg-accent' : 'bg-gray-300 dark:bg-gray-600'}`}>
                  <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${showLofi ? 'translate-x-4' : 'translate-x-0'}`} />
              </div>
            </button>

            {/* Language Selector */}
            <div className="flex items-center justify-between p-3 rounded-xl border border-border bg-canvas">
               <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-surface shadow-sm text-secondary"><Globe size={18} /></div>
                  <span className="block text-sm font-semibold text-primary">{t('settings_language')}</span>
               </div>
               <div className="flex gap-1 bg-surface p-1 rounded-lg border border-border">
                  {['en', 'pt', 'es'].map((lang) => (
                    <button
                      key={lang}
                      onClick={() => onLanguageChange(lang as Language)}
                      className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
                        currentLanguage === lang 
                          ? 'bg-accent text-white shadow-sm' 
                          : 'text-secondary hover:text-primary'
                      }`}
                    >
                      {lang.toUpperCase()}
                    </button>
                  ))}
               </div>
            </div>
          </div>
          
          <div className="h-px bg-border" />
          
          {/* Project Management */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-secondary uppercase tracking-wider">{t('settings_project')}</h4>
            <div className="grid grid-cols-2 gap-3">
               <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".json" />
              <button onClick={() => fileInputRef.current?.click()} className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl border border-dashed border-border hover:border-accent hover:bg-surface-hover transition-all text-secondary hover:text-accent group">
                <div className="p-2 bg-surface rounded-full text-accent group-hover:scale-110 transition-transform"><Upload size={20} /></div>
                <span className="text-sm font-semibold">{t('settings_load')}</span>
              </button>
              <button onClick={() => { onDownload(); onClose(); }} className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl border border-dashed border-border hover:border-green-500 hover:bg-surface-hover transition-all text-secondary hover:text-green-500 group">
                <div className="p-2 bg-surface rounded-full text-green-500 group-hover:scale-110 transition-transform"><Download size={20} /></div>
                <span className="text-sm font-semibold">{t('settings_save')}</span>
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
