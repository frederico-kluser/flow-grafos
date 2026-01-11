import React, { useState } from 'react';
import { Settings, Play, AlertCircle, Undo2, Redo2, Plus, Minus, Maximize } from 'lucide-react';
import { SettingsPanel } from './SettingsPanel';

interface ValidationError {
  id: string;
  message: string;
}

interface GraphControlsProps {
  isDark: boolean;
  toggleTheme: () => void;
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
  getNodeLabel: (id: string) => string;
  
  // New props for Settings
  onUpload: (file: File) => void;
  onDownload: () => void;
  currentBgColor: string | null | undefined;
  onBgColorChange: (color: string | null) => void;
}

/**
 * Floating HUD with Playback, History, Viewport controls AND Settings.
 */
export const GraphControls: React.FC<GraphControlsProps> = ({
  isDark,
  toggleTheme,
  isSimulating,
  canRunSimulation,
  toggleSimulation,
  validationErrors,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onZoomIn,
  onZoomOut,
  onResetView,
  getNodeLabel,
  onUpload,
  onDownload,
  currentBgColor,
  onBgColorChange
}) => {
  const [showSettings, setShowSettings] = useState(false);

  // Generate tooltip text for Play button
  const playButtonTooltip = canRunSimulation 
    ? "Simulate Run" 
    : "Cannot run:\n" + validationErrors.map(e => {
        return `- ${getNodeLabel(e.id)}: ${e.message}`;
      }).join('\n');

  return (
    <>
      {/* Modal is rendered outside the small controls container to ensure correct stacking context if needed, 
          though fixed positioning usually handles this. */}
      {showSettings && (
          <SettingsPanel
            isDark={isDark}
            toggleTheme={toggleTheme}
            onUpload={onUpload}
            onDownload={onDownload}
            currentBgColor={currentBgColor}
            onBgColorChange={onBgColorChange}
            onClose={() => setShowSettings(false)}
          />
      )}

      <div 
        className="absolute bottom-6 right-6 flex flex-col items-end gap-2 pointer-events-none z-50"
      >
        {/* Main Controls Column */}
        <div 
          className="flex flex-col gap-2 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-100 dark:border-gray-700 p-1 pointer-events-auto"
          onMouseDown={(e) => e.stopPropagation()}
        >
          {/* Settings Toggle */}
          <button 
            className={`p-2 rounded transition-colors ${showSettings ? 'bg-gray-100 dark:bg-gray-700 text-blue-500' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
            onClick={() => setShowSettings(true)}
            title="Settings & Theme"
          >
            <Settings size={20} />
          </button>

          <div className="h-px bg-gray-100 dark:bg-gray-700 mx-2 my-1" />
          
          {/* Simulation */}
          <button 
            className={`p-2 rounded transition-all duration-300 relative ${
              isSimulating 
                ? 'text-green-500 bg-green-50 dark:bg-green-900/20' 
                : !canRunSimulation
                  ? 'text-gray-400 bg-gray-100 dark:bg-gray-800 opacity-50 cursor-not-allowed'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
            }`}
            onClick={toggleSimulation}
            disabled={!canRunSimulation}
            title={playButtonTooltip}
          >
            {canRunSimulation ? (
              <Play size={20} className={isSimulating ? "fill-current" : ""} />
            ) : (
              <AlertCircle size={20} className="text-red-400" />
            )}
          </button>
          
          <div className="h-px bg-gray-100 dark:bg-gray-700 mx-2 my-1" />

          {/* History */}
          <button 
            className="p-2 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
          >
            <Undo2 size={20} />
          </button>
          <button 
            className="p-2 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Y)"
          >
            <Redo2 size={20} />
          </button>

          <div className="h-px bg-gray-100 dark:bg-gray-700 mx-2 my-1" />
          
          {/* Zoom */}
          <button className="p-2 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 rounded transition-colors" onClick={onZoomIn}>
            <Plus size={20} />
          </button>
          <button className="p-2 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 rounded transition-colors" onClick={onZoomOut}>
            <Minus size={20} />
          </button>
          <button className="p-2 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 rounded transition-colors" onClick={onResetView}>
            <Maximize size={20} />
          </button>
        </div>
      </div>
    </>
  );
};