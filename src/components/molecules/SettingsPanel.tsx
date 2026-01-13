import React, { useRef } from 'react';
import { Upload, Download, Moon, Sun, RefreshCcw, X, Globe, Headphones, Music, Heart } from 'lucide-react';
import { Language } from '../../i18n/locales';

interface SettingsPanelProps {
  isDark: boolean;
  toggleTheme: () => void;
  showLofi: boolean;
  toggleLofi: () => void;
  onUpload: (file: File) => void;
  onDownload: () => void;
  currentBgColor: string | null | undefined;
  onBgColorChange: (color: string | null) => void;
  onClose: () => void;
  currentLanguage: Language;
  onLanguageChange: (lang: Language) => void;
  t: (key: any) => string;
}

const COLOR_PRESETS = [
  { name: 'Default', light: null, dark: null },
  { name: 'Slate', light: '#f1f5f9', dark: '#0f172a' },
  { name: 'Zinc', light: '#f4f4f5', dark: '#18181b' },
  { name: 'Blue', light: '#eff6ff', dark: '#172554' },
  { name: 'Rose', light: '#fff1f2', dark: '#4c0519' },
  { name: 'Amber', light: '#fffbeb', dark: '#451a03' },
];

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  isDark, toggleTheme, showLofi, toggleLofi, onUpload, onDownload, currentBgColor, onBgColorChange, onClose,
  currentLanguage, onLanguageChange, t
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) { onUpload(file); onClose(); }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden animate-in zoom-in-95 fade-in duration-200 slide-in-from-bottom-4" onClick={(e) => e.stopPropagation()}>
        <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 bg-gray-50/80 dark:bg-gray-900/50 flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">{t('settings_title')}</h3>
          <button onClick={onClose} className="p-1 rounded-full text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"><X size={20} /></button>
        </div>
        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-200 dark:scrollbar-thumb-gray-700">
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">{t('settings_appearance')}</h4>
            
            {/* Theme Toggle */}
            <button onClick={toggleTheme} className="w-full flex items-center justify-between p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 hover:border-blue-300 dark:hover:border-blue-700 transition-all group">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-white dark:bg-gray-800 shadow-sm text-gray-600 dark:text-gray-300 group-hover:text-blue-500 transition-colors">{isDark ? <Moon size={18} /> : <Sun size={18} />}</div>
                <div className="text-left"><span className="block text-sm font-semibold text-gray-700 dark:text-gray-200">{isDark ? t('settings_dark') : t('settings_light')}</span></div>
              </div>
              <div className={`w-10 h-6 rounded-full relative transition-colors ${isDark ? 'bg-blue-600' : 'bg-gray-300'}`}><div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${isDark ? 'translate-x-4' : 'translate-x-0'}`} /></div>
            </button>

            {/* Lo-Fi Mode Toggle */}
            <button onClick={toggleLofi} className="w-full flex items-center justify-between p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 hover:border-indigo-300 dark:hover:border-indigo-700 transition-all group">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-white dark:bg-gray-800 shadow-sm text-gray-600 dark:text-gray-300 group-hover:text-indigo-500 transition-colors">
                    {showLofi ? <Headphones size={18} /> : <Music size={18} />}
                </div>
                <div className="text-left">
                    <span className="block text-sm font-semibold text-gray-700 dark:text-gray-200">{t('lofi_title')}</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">Background Video & Audio</span>
                </div>
              </div>
              <div className={`w-10 h-6 rounded-full relative transition-colors ${showLofi ? 'bg-indigo-600' : 'bg-gray-300'}`}>
                  <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${showLofi ? 'translate-x-4' : 'translate-x-0'}`} />
              </div>
            </button>

            {/* Language Selector */}
            <div className="flex items-center justify-between p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
               <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-white dark:bg-gray-800 shadow-sm text-gray-600 dark:text-gray-300"><Globe size={18} /></div>
                  <span className="block text-sm font-semibold text-gray-700 dark:text-gray-200">{t('settings_language')}</span>
               </div>
               <div className="flex gap-1 bg-white dark:bg-gray-800 p-1 rounded-lg border border-gray-200 dark:border-gray-700">
                  {['en', 'pt', 'es'].map((lang) => (
                    <button
                      key={lang}
                      onClick={() => onLanguageChange(lang as Language)}
                      className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
                        currentLanguage === lang 
                          ? 'bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300 shadow-sm' 
                          : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                      }`}
                    >
                      {lang.toUpperCase()}
                    </button>
                  ))}
               </div>
            </div>

            <div>
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-3">Canvas Background</span>
              <div className="flex flex-wrap gap-3">
                {COLOR_PRESETS.map((preset) => {
                  const colorValue = isDark ? preset.dark : preset.light;
                  const isActive = preset.name === 'Default' ? (currentBgColor === null || currentBgColor === undefined) : currentBgColor === colorValue;
                  return (
                    <button key={preset.name} onClick={() => onBgColorChange(colorValue)} title={preset.name} className={`w-10 h-10 rounded-full border-2 transition-all flex items-center justify-center shadow-sm hover:scale-110 active:scale-95 ${isActive ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'}`} style={{ backgroundColor: colorValue || (isDark ? '#030712' : '#f9fafb') }}>
                       {preset.name === 'Default' && <RefreshCcw size={14} className={isDark ? "text-gray-500" : "text-gray-400"} />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          
          <div className="h-px bg-gray-100 dark:bg-gray-700" />
          
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">{t('settings_project')}</h4>
            <div className="grid grid-cols-2 gap-3">
               <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".json" />
              <button onClick={() => fileInputRef.current?.click()} className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl border border-dashed border-gray-300 dark:border-gray-600 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all text-gray-600 dark:text-gray-300 group">
                <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-full text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform"><Upload size={20} /></div>
                <span className="text-sm font-semibold">{t('settings_load')}</span>
              </button>
              <button onClick={() => { onDownload(); onClose(); }} className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl border border-dashed border-gray-300 dark:border-gray-600 hover:border-green-400 dark:hover:border-green-500 hover:bg-green-50 dark:hover:bg-green-900/20 transition-all text-gray-600 dark:text-gray-300 group">
                <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-full text-green-600 dark:text-green-400 group-hover:scale-110 transition-transform"><Download size={20} /></div>
                <span className="text-sm font-semibold">{t('settings_save')}</span>
              </button>
            </div>
          </div>

          <div className="h-px bg-gray-100 dark:bg-gray-700" />

          {/* Donation / Support Section */}
          <div className="space-y-4">
             <h4 className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">{t('settings_support')}</h4>
             <a 
               href="https://www.paypal.com/donate/?business=38FUTZRLYFZA2&no_recurring=0&item_name=Code+runs+on+logic%2C+I+run+on+coffee.+Fuel+the+next+update%21+%E2%98%95&currency_code=USD"
               target="_blank" 
               rel="noopener noreferrer"
               className="w-full flex items-center justify-center gap-3 p-4 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white shadow-lg shadow-pink-500/20 transition-all transform hover:scale-[1.02] active:scale-95"
             >
                <Heart size={20} className="fill-white" />
                <span className="font-bold">{t('settings_donate')}</span>
             </a>
          </div>

        </div>
      </div>
    </div>
  );
};