import React, { useState } from 'react';
import { Settings, Play, AlertCircle, Undo2, Redo2, Plus, Minus, Maximize, Layout } from 'lucide-react';
import { SettingsPanel } from './SettingsPanel';
import { Language } from '../../i18n/locales';

interface ValidationError {
  id: string;
  message: string;
}

interface GraphControlsProps {
  isDark: boolean;
  toggleTheme: () => void;
  showLofi: boolean;
  toggleLofi: () => void;
  isSimulating: boolean;
  canRunSimulation: boolean;
  toggleSimulation: () => void;
  validationErrors: ValidationError[];
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  onAutoLayout: () => void; 
  getNodeLabel: (id: string) => string;
  onUpload: (file: File) => void;
  onDownload: () => void;
  currentBgColor: string | null | undefined;
  onBgColorChange: (color: string | null) => void;
  
  // Language Support
  currentLanguage: Language;
  onLanguageChange: (lang: Language) => void;
  t: (key: any) => string;
}

export const GraphControls: React.FC<GraphControlsProps> = ({
  isDark, toggleTheme, showLofi, toggleLofi, isSimulating, canRunSimulation, toggleSimulation, validationErrors,
  canUndo, canRedo, onUndo, onRedo, onZoomIn, onZoomOut, onResetView, onAutoLayout, getNodeLabel,
  onUpload, onDownload, currentBgColor, onBgColorChange,
  currentLanguage, onLanguageChange, t
}) => {
  const [showSettings, setShowSettings] = useState(false);
  const playButtonTooltip = canRunSimulation ? "Simulate Run" : "Cannot run:\n" + validationErrors.map(e => `- ${getNodeLabel(e.id)}: ${e.message}`).join('\n');

  // Dracula Colors
  const activeColor = "text-[#bd93f9]"; // Purple
  const hoverColor = "hover:bg-gray-50 dark:hover:bg-[#44475a]";
  const textColor = "text-gray-600 dark:text-[#f8f8f2]";

  return (
    <>
      {showSettings && (
          <SettingsPanel
            isDark={isDark} toggleTheme={toggleTheme} 
            showLofi={showLofi} toggleLofi={toggleLofi}
            onUpload={onUpload} onDownload={onDownload}
            currentBgColor={currentBgColor} onBgColorChange={onBgColorChange} onClose={() => setShowSettings(false)}
            currentLanguage={currentLanguage} onLanguageChange={onLanguageChange} t={t}
          />
      )}
      <div className="absolute bottom-6 right-6 flex flex-col items-end gap-2 pointer-events-none z-50">
        <div id="tour-controls" className="flex flex-col gap-2 bg-white dark:bg-[#282a36] rounded-lg shadow-lg border border-gray-100 dark:border-[#44475a] p-1 pointer-events-auto" onMouseDown={(e) => e.stopPropagation()}>
          
          <button className={`p-2 rounded transition-colors ${showSettings ? `bg-gray-100 dark:bg-[#44475a] ${activeColor}` : `${textColor} ${hoverColor}`}`} onClick={() => setShowSettings(true)} title="Settings & Theme"><Settings size={20} /></button>
          
          <div className="h-px bg-gray-100 dark:bg-[#44475a] mx-2 my-1" />
          
          {/* Auto Layout Button */}
          <button className={`p-2 ${hoverColor} ${textColor} rounded transition-colors`} onClick={onAutoLayout} title="Auto-Route PCB Layout"><Layout size={20} /></button>
          
          <div className="h-px bg-gray-100 dark:bg-[#44475a] mx-2 my-1" />
          
          <button className={`p-2 rounded transition-all duration-300 relative ${isSimulating ? 'text-[#50fa7b] bg-[#50fa7b]/10' : !canRunSimulation ? 'text-gray-400 bg-gray-100 dark:bg-[#44475a]/50 opacity-50 cursor-not-allowed' : `${textColor} ${hoverColor}`}`} onClick={toggleSimulation} disabled={!canRunSimulation} title={playButtonTooltip}>
            {canRunSimulation ? (<Play size={20} className={isSimulating ? "fill-current" : ""} />) : (<AlertCircle size={20} className="text-[#ff5555]" />)}
          </button>
          <div className="h-px bg-gray-100 dark:bg-[#44475a] mx-2 my-1" />
          
          <button className={`p-2 ${hoverColor} ${textColor} rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed`} onClick={onUndo} disabled={!canUndo} title="Undo (Ctrl+Z)"><Undo2 size={20} /></button>
          <button className={`p-2 ${hoverColor} ${textColor} rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed`} onClick={onRedo} disabled={!canRedo} title="Redo (Ctrl+Y)"><Redo2 size={20} /></button>
          
          <div className="h-px bg-gray-100 dark:bg-[#44475a] mx-2 my-1" />
          
          <button className={`p-2 ${hoverColor} ${textColor} rounded transition-colors`} onClick={onZoomIn}><Plus size={20} /></button>
          <button className={`p-2 ${hoverColor} ${textColor} rounded transition-colors`} onClick={onZoomOut}><Minus size={20} /></button>
          <button className={`p-2 ${hoverColor} ${textColor} rounded transition-colors`} onClick={onResetView}><Maximize size={20} /></button>
        </div>
      </div>
    </>
  );
};