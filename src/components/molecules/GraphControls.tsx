import React, { useState } from 'react';
import { Settings, Undo2, Redo2, Plus, Minus, Maximize, Layout, FileDown } from 'lucide-react';
import { SettingsPanel } from './SettingsPanel';
import { Language } from '../../i18n/locales';
import { ThemeName } from '../../hooks/useTheme';

interface GraphControlsProps {
  currentTheme: ThemeName;
  changeTheme: (theme: ThemeName) => void;
  showLofi: boolean;
  toggleLofi: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  onAutoLayout: () => void; 
  onExportPDF: () => void; // New prop for PDF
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
  currentTheme, changeTheme, showLofi, toggleLofi,
  canUndo, canRedo, onUndo, onRedo, onZoomIn, onZoomOut, onResetView, onAutoLayout, onExportPDF,
  onUpload, onDownload, currentBgColor, onBgColorChange,
  currentLanguage, onLanguageChange, t
}) => {
  const [showSettings, setShowSettings] = useState(false);

  // Semantic Colors
  const activeColor = "text-accent"; 
  const hoverColor = "hover:bg-surface-hover";
  const textColor = "text-secondary";

  return (
    <>
      {showSettings && (
          <SettingsPanel
            currentTheme={currentTheme} changeTheme={changeTheme}
            showLofi={showLofi} toggleLofi={toggleLofi}
            onUpload={onUpload} onDownload={onDownload}
            currentBgColor={currentBgColor} onBgColorChange={onBgColorChange} onClose={() => setShowSettings(false)}
            currentLanguage={currentLanguage} onLanguageChange={onLanguageChange} t={t}
          />
      )}
      <div className="absolute bottom-6 right-6 flex flex-col items-end gap-2 pointer-events-none z-50 no-print graph-controls">
        <div id="tour-controls" className="flex flex-col gap-2 bg-surface rounded-lg shadow-lg border border-border p-1 pointer-events-auto" onMouseDown={(e) => e.stopPropagation()}>
          
          <button className={`p-2 rounded transition-colors ${showSettings ? `bg-surface-hover ${activeColor}` : `${textColor} ${hoverColor}`}`} onClick={() => setShowSettings(true)} title="Settings & Theme"><Settings size={20} /></button>
          
          <div className="h-px bg-border mx-2 my-1" />
          
          {/* Auto Layout Button */}
          <button id="tour-auto-layout" className={`p-2 ${hoverColor} ${textColor} rounded transition-colors`} onClick={onAutoLayout} title="Auto-Route Layout"><Layout size={20} /></button>
          
          {/* PDF Export Button */}
          <button className={`p-2 ${hoverColor} ${textColor} rounded transition-colors`} onClick={onExportPDF} title="Export to PDF (Zoom to Fit)"><FileDown size={20} /></button>

          <div className="h-px bg-border mx-2 my-1" />
          
          <button id="tour-undo" className={`p-2 ${hoverColor} ${textColor} rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed`} onClick={onUndo} disabled={!canUndo} title="Undo (Ctrl+Z)"><Undo2 size={20} /></button>
          <button id="tour-redo" className={`p-2 ${hoverColor} ${textColor} rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed`} onClick={onRedo} disabled={!canRedo} title="Redo (Ctrl+Y)"><Redo2 size={20} /></button>
          
          <div className="h-px bg-border mx-2 my-1" />
          
          <button className={`p-2 ${hoverColor} ${textColor} rounded transition-colors`} onClick={onZoomIn}><Plus size={20} /></button>
          <button className={`p-2 ${hoverColor} ${textColor} rounded transition-colors`} onClick={onZoomOut}><Minus size={20} /></button>
          <button className={`p-2 ${hoverColor} ${textColor} rounded transition-colors`} onClick={onResetView}><Maximize size={20} /></button>
        </div>
      </div>
    </>
  );
};