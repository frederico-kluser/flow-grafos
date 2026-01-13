import React, { useState, useRef, useEffect } from 'react';
import { Headphones, Volume2, VolumeX, Eye, Link as LinkIcon, ChevronDown, Check } from 'lucide-react';
import { getYouTubeID } from '../../shared/utils/youtube';

interface LofiSettings {
  url: string;
  videoId: string | null;
  volume: number;
  opacity: number;
  isActive: boolean;
}

interface LofiMenuProps {
  settings: LofiSettings;
  onUpdate: (settings: LofiSettings) => void;
  t: (key: any) => string;
}

export const LofiMenu: React.FC<LofiMenuProps> = ({ settings, onUpdate, t }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [tempUrl, setTempUrl] = useState(settings.url);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const url = e.target.value;
    setTempUrl(url);
    const id = getYouTubeID(url);
    if (id) {
      onUpdate({ ...settings, url, videoId: id, isActive: true });
    } else {
      // If cleared or invalid, just update text, don't break videoId yet unless cleared
      if (url === '') onUpdate({ ...settings, url: '', videoId: null, isActive: false });
    }
  };

  const toggleActive = () => {
    onUpdate({ ...settings, isActive: !settings.isActive });
  };

  return (
    <div className="relative z-50" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all border shadow-sm ${
          settings.isActive && settings.videoId
            ? 'bg-indigo-600 border-indigo-700 text-white' 
            : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700'
        }`}
      >
        <Headphones size={16} className={settings.isActive && settings.videoId ? "animate-pulse" : ""} />
        <span className="text-xs font-bold uppercase tracking-wider hidden sm:inline">{t('lofi_title')}</span>
        <ChevronDown size={14} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-72 bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 p-4 animate-in fade-in zoom-in-95 duration-200">
          
          {/* Header / Toggle */}
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100 dark:border-gray-700">
             <span className="text-sm font-bold text-gray-900 dark:text-white">{t('lofi_title')}</span>
             <button 
                onClick={toggleActive}
                className={`w-10 h-5 rounded-full relative transition-colors ${settings.isActive ? 'bg-indigo-500' : 'bg-gray-300 dark:bg-gray-600'}`}
             >
                <div className={`absolute top-1 left-1 w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${settings.isActive ? 'translate-x-5' : 'translate-x-0'}`} />
             </button>
          </div>

          <div className="space-y-4">
            {/* Link Input */}
            <div className="space-y-1">
               <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 flex items-center gap-1">
                  <LinkIcon size={12} /> {t('lofi_link')}
               </label>
               <input 
                 type="text"
                 value={tempUrl}
                 onChange={handleUrlChange}
                 placeholder={t('lofi_placeholder')}
                 className="w-full px-3 py-2 text-xs rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-200 outline-none focus:ring-2 focus:ring-indigo-500"
               />
            </div>

            {/* Volume */}
            <div className="space-y-1">
               <div className="flex justify-between">
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 flex items-center gap-1">
                      {settings.volume === 0 ? <VolumeX size={12} /> : <Volume2 size={12} />} {t('lofi_volume')}
                  </label>
                  <span className="text-xs font-mono text-gray-400">{settings.volume}%</span>
               </div>
               <input 
                 type="range"
                 min="0" max="100"
                 value={settings.volume}
                 onChange={(e) => onUpdate({ ...settings, volume: parseInt(e.target.value) })}
                 className="w-full h-1.5 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
               />
            </div>

            {/* Opacity */}
            <div className="space-y-1">
               <div className="flex justify-between">
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 flex items-center gap-1">
                      <Eye size={12} /> {t('lofi_opacity')}
                  </label>
                  <span className="text-xs font-mono text-gray-400">{settings.opacity}%</span>
               </div>
               <input 
                 type="range"
                 min="0" max="100"
                 value={settings.opacity}
                 onChange={(e) => onUpdate({ ...settings, opacity: parseInt(e.target.value) })}
                 className="w-full h-1.5 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
               />
               <p className="text-[10px] text-gray-400 mt-1 italic text-center">Lower = More Video Visible</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};