import React, { useState, useRef, useEffect } from 'react';
import { Headphones, Volume2, VolumeX, Eye, Link as LinkIcon, ChevronDown, Check, Upload, Film, Youtube } from 'lucide-react';
import { getYouTubeID } from '../../shared/utils/youtube';

export interface LofiSettings {
  sourceType: 'youtube' | 'local';
  url: string; // YouTube URL
  videoId: string | null;
  localUrl: string | null; // Blob URL for local file
  localFileName: string | null;
  volume: number;
  opacity: number;
  isActive: boolean;
}

interface LofiMenuProps {
  settings: LofiSettings;
  onUpdate: (settings: LofiSettings) => void;
  onMenuOpen?: () => void;
  t: (key: any) => string;
}

export const LofiMenu: React.FC<LofiMenuProps> = ({ settings, onUpdate, onMenuOpen, t }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [tempUrl, setTempUrl] = useState(settings.url);
  const menuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
      onUpdate({ ...settings, sourceType: 'youtube', url, videoId: id, isActive: true });
    } else {
      if (url === '') onUpdate({ ...settings, sourceType: 'youtube', url: '', videoId: null, isActive: false });
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const localUrl = URL.createObjectURL(file);
      onUpdate({ 
        ...settings, 
        sourceType: 'local', 
        localUrl: localUrl, 
        localFileName: file.name,
        isActive: true 
      });
    }
  };

  const toggleActive = () => {
    onUpdate({ ...settings, isActive: !settings.isActive });
  };

  const toggleMenu = () => {
    const newState = !isOpen;
    setIsOpen(newState);
    if (newState && onMenuOpen) {
        onMenuOpen();
    }
  };

  const switchSource = (type: 'youtube' | 'local') => {
    onUpdate({ ...settings, sourceType: type, isActive: true });
  };

  return (
    <div className="relative z-50" ref={menuRef}>
      <button
        onClick={toggleMenu}
        className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all border shadow-sm ${
          settings.isActive
            ? 'bg-accent border-accent text-white' 
            : 'bg-surface border-border text-secondary hover:bg-surface-hover hover:text-primary'
        }`}
      >
        <Headphones size={16} className={settings.isActive ? "animate-pulse" : ""} />
        <span className="text-xs font-bold uppercase tracking-wider hidden sm:inline">{t('lofi_title')}</span>
        <ChevronDown size={14} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div id="lofi-content" className="absolute top-full left-0 mt-2 w-80 bg-surface rounded-xl shadow-2xl border border-border p-4 animate-in fade-in zoom-in-95 duration-200">
          
          {/* Header / Toggle */}
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-border">
             <span className="text-sm font-bold text-primary">{t('lofi_title')}</span>
             <button 
                onClick={toggleActive}
                className={`w-10 h-5 rounded-full relative transition-colors ${settings.isActive ? 'bg-accent' : 'bg-surface-hover'}`}
             >
                <div className={`absolute top-1 left-1 w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${settings.isActive ? 'translate-x-5' : 'translate-x-0'}`} />
             </button>
          </div>

          <div className="space-y-4">
            
            {/* Source Tabs */}
            <div className="flex bg-surface-hover p-1 rounded-lg">
                <button 
                    onClick={() => switchSource('youtube')}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-[10px] font-bold uppercase transition-all ${settings.sourceType === 'youtube' ? 'bg-surface text-accent shadow-sm' : 'text-secondary hover:text-primary'}`}
                >
                    <Youtube size={12} /> YouTube
                </button>
                <button 
                    onClick={() => switchSource('local')}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-[10px] font-bold uppercase transition-all ${settings.sourceType === 'local' ? 'bg-surface text-accent shadow-sm' : 'text-secondary hover:text-primary'}`}
                >
                    <Film size={12} /> Local Video
                </button>
            </div>

            {/* Source Input */}
            {settings.sourceType === 'youtube' ? (
                <div className="space-y-1">
                   <label className="text-xs font-semibold text-secondary flex items-center gap-1">
                      <LinkIcon size={12} /> {t('lofi_link')}
                   </label>
                   <input 
                     type="text"
                     value={tempUrl}
                     onChange={handleUrlChange}
                     placeholder={t('lofi_placeholder')}
                     className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-canvas text-primary outline-none focus:ring-2 focus:ring-accent"
                   />
                </div>
            ) : (
                <div className="space-y-2">
                    <label className="text-xs font-semibold text-secondary flex items-center gap-1">
                      <Upload size={12} /> Upload Video
                   </label>
                   <input 
                        type="file" 
                        ref={fileInputRef} 
                        accept="video/*" 
                        onChange={handleFileUpload} 
                        className="hidden" 
                   />
                   <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full border-2 border-dashed border-border hover:border-accent hover:bg-surface-hover rounded-lg p-3 flex flex-col items-center justify-center gap-1 text-secondary transition-all"
                   >
                        {settings.localFileName ? (
                            <>
                                <Film size={20} className="text-accent" />
                                <span className="text-xs text-accent font-medium truncate max-w-[200px]">{settings.localFileName}</span>
                                <span className="text-[9px] text-secondary">Click to replace</span>
                            </>
                        ) : (
                            <>
                                <Upload size={16} />
                                <span className="text-xs font-medium">Click to select video</span>
                            </>
                        )}
                   </button>
                </div>
            )}

            {/* Volume */}
            <div className="space-y-1">
               <div className="flex justify-between">
                  <label className="text-xs font-semibold text-secondary flex items-center gap-1">
                      {settings.volume === 0 ? <VolumeX size={12} /> : <Volume2 size={12} />} {t('lofi_volume')}
                  </label>
                  <span className="text-xs font-mono text-secondary">{settings.volume}%</span>
               </div>
               <input 
                 type="range"
                 min="0" max="100"
                 value={settings.volume}
                 onChange={(e) => onUpdate({ ...settings, volume: parseInt(e.target.value) })}
                 onMouseDown={(e) => e.stopPropagation()} 
                 className="w-full h-1.5 bg-surface-hover rounded-lg appearance-none cursor-pointer accent-accent"
               />
            </div>

            {/* Opacity */}
            <div className="space-y-1">
               <div className="flex justify-between">
                  <label className="text-xs font-semibold text-secondary flex items-center gap-1">
                      <Eye size={12} /> {t('lofi_opacity')}
                  </label>
                  <span className="text-xs font-mono text-secondary">{settings.opacity}%</span>
               </div>
               <input 
                 type="range"
                 min="0" max="100"
                 value={settings.opacity}
                 onChange={(e) => onUpdate({ ...settings, opacity: parseInt(e.target.value) })}
                 onMouseDown={(e) => e.stopPropagation()}
                 className="w-full h-1.5 bg-surface-hover rounded-lg appearance-none cursor-pointer accent-accent"
               />
               <p className="text-[10px] text-secondary mt-1 italic text-center">Lower = More Video Visible</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
