import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, Plus, FolderOpen, Trash2, AlertTriangle, Pencil, Upload, Download } from 'lucide-react';
import { ProjectMetadata } from '../../shared/utils/persistence';

interface ProjectManagerProps {
  currentProjectId: string | null;
  currentProjectName: string;
  projects: ProjectMetadata[];
  onSelectProject: (id: string) => void;
  onRequestNewProject: () => void;
  onRenameProject: () => void;
  onDeleteProject: (id: string) => void;
  onUpload: (file: File) => void;
  onDownload: () => void;
  isSaving: boolean;
}

export const ProjectManager: React.FC<ProjectManagerProps> = ({
  currentProjectId,
  currentProjectName,
  projects,
  onSelectProject,
  onRequestNewProject,
  onRenameProject,
  onDeleteProject,
  onUpload,
  onDownload,
  isSaving
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onUpload(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const formatDate = (ms: number) => {
    return new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="absolute top-6 left-6 z-50 flex items-center gap-3" ref={dropdownRef}>
      
      {/* Trigger Button */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-3 bg-white dark:bg-[#282a36] rounded-lg shadow-md border border-gray-200 dark:border-[#44475a] px-3 py-2 transition-all hover:bg-gray-50 dark:hover:bg-[#44475a] max-w-[240px] group"
      >
        <div className="bg-[#bd93f9]/20 p-1.5 rounded text-[#bd93f9]">
          <FolderOpen size={16} />
        </div>
        <div className="flex flex-col items-start overflow-hidden flex-1 min-w-0">
            <span className="text-xs font-bold text-gray-400 dark:text-[#6272a4] uppercase tracking-wider">Project</span>
            <span className="text-sm font-semibold text-gray-800 dark:text-[#f8f8f2] truncate w-full text-left">
                {currentProjectName || 'Untitled'}
            </span>
        </div>
        <div 
            onClick={(e) => { e.stopPropagation(); onRenameProject(); setIsOpen(false); }}
            className="p-1 rounded-md text-gray-400 hover:text-[#bd93f9] hover:bg-[#bd93f9]/10 opacity-0 group-hover:opacity-100 transition-all"
            title="Rename Project"
        >
            <Pencil size={14} />
        </div>
        <ChevronDown size={14} className={`text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Upload/Download Buttons */}
      <div className="flex items-center gap-1 bg-white dark:bg-[#282a36] rounded-lg shadow-md border border-gray-200 dark:border-[#44475a] p-1">
        <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".json" />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="p-2 rounded-md text-gray-500 dark:text-[#6272a4] hover:text-[#bd93f9] hover:bg-[#bd93f9]/10 transition-all"
          title="Upload Project"
        >
          <Upload size={16} />
        </button>
        <button
          onClick={onDownload}
          className="p-2 rounded-md text-gray-500 dark:text-[#6272a4] hover:text-green-500 hover:bg-green-500/10 transition-all"
          title="Download Project"
        >
          <Download size={16} />
        </button>
      </div>

      {/* Save Indicator */}
      {isSaving && (
          <span className="text-xs font-medium text-gray-400 dark:text-[#6272a4] animate-pulse">Saving...</span>
      )}

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-72 bg-white dark:bg-[#282a36] rounded-xl shadow-2xl border border-gray-200 dark:border-[#44475a] overflow-hidden animate-in fade-in zoom-in-95 duration-200 origin-top-left">
          
          {/* Warning Banner */}
          <div className="bg-[#ffb86c]/20 p-3 border-b border-[#ffb86c]/30 flex gap-2">
             <AlertTriangle size={16} className="text-[#ffb86c] shrink-0 mt-0.5" />
             <div className="text-[10px] leading-relaxed text-[#ffb86c] dark:text-[#ffb86c] font-medium">
                Projects are saved in <b>Browser Memory</b>. Clearing cache will delete them. Please download JSON backups regularly.
             </div>
          </div>

          {/* Project List */}
          <div className="max-h-[300px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-200 dark:scrollbar-thumb-[#44475a]">
             <div className="px-3 py-2 text-xs font-bold text-gray-400 dark:text-[#6272a4] uppercase tracking-wider">Your Projects</div>
             {projects.map((proj) => (
               <div 
                 key={proj.id}
                 className={`group flex items-center justify-between px-4 py-3 hover:bg-gray-50 dark:hover:bg-[#44475a]/50 cursor-pointer transition-colors border-l-4 ${currentProjectId === proj.id ? 'border-[#bd93f9] bg-[#bd93f9]/10' : 'border-transparent'}`}
                 onClick={() => { onSelectProject(proj.id); setIsOpen(false); }}
               >
                  <div className="overflow-hidden">
                      <h4 className={`text-sm font-bold truncate ${currentProjectId === proj.id ? 'text-[#bd93f9]' : 'text-gray-700 dark:text-[#f8f8f2]'}`}>
                        {proj.name}
                      </h4>
                      <p className="text-[10px] text-gray-400 dark:text-[#6272a4]">
                        {formatDate(proj.lastModified)}
                      </p>
                  </div>
                  
                  <button 
                    onClick={(e) => { e.stopPropagation(); onDeleteProject(proj.id); }}
                    className="p-1.5 text-gray-400 hover:text-[#ff5555] hover:bg-[#ff5555]/10 rounded opacity-0 group-hover:opacity-100 transition-all"
                    title="Delete Project"
                  >
                    <Trash2 size={14} />
                  </button>
               </div>
             ))}
          </div>

          {/* Footer Actions */}
          <div className="p-2 border-t border-gray-100 dark:border-[#44475a] bg-gray-50 dark:bg-[#44475a]/30">
             <button 
                onClick={() => { onRequestNewProject(); setIsOpen(false); }}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-[#bd93f9] hover:bg-[#a77bf3] text-white rounded-lg text-xs font-bold transition-all shadow-sm active:scale-95"
             >
                <Plus size={14} /> New Project
             </button>
          </div>
        </div>
      )}
    </div>
  );
};