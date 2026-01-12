import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, Plus, FolderOpen, Trash2, AlertTriangle, Pencil } from 'lucide-react';
import { ProjectMetadata } from '../../shared/utils/persistence';

interface ProjectManagerProps {
  currentProjectId: string | null;
  currentProjectName: string;
  projects: ProjectMetadata[];
  onSelectProject: (id: string) => void;
  onRequestNewProject: () => void;
  onRenameProject: () => void;
  onDeleteProject: (id: string) => void;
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
  isSaving
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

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
        className="flex items-center gap-3 bg-white dark:bg-gray-800 rounded-lg shadow-md border border-gray-200 dark:border-gray-700 px-3 py-2 transition-all hover:bg-gray-50 dark:hover:bg-gray-700 max-w-[240px] group"
      >
        <div className="bg-indigo-100 dark:bg-indigo-900/30 p-1.5 rounded text-indigo-600 dark:text-indigo-400">
          <FolderOpen size={16} />
        </div>
        <div className="flex flex-col items-start overflow-hidden flex-1 min-w-0">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Project</span>
            <span className="text-sm font-semibold text-gray-800 dark:text-gray-200 truncate w-full text-left">
                {currentProjectName || 'Untitled'}
            </span>
        </div>
        <div 
            onClick={(e) => { e.stopPropagation(); onRenameProject(); setIsOpen(false); }}
            className="p-1 rounded-md text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 opacity-0 group-hover:opacity-100 transition-all"
            title="Rename Project"
        >
            <Pencil size={14} />
        </div>
        <ChevronDown size={14} className={`text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Save Indicator */}
      {isSaving && (
          <span className="text-xs font-medium text-gray-400 animate-pulse">Saving...</span>
      )}

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-72 bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden animate-in fade-in zoom-in-95 duration-200 origin-top-left">
          
          {/* Warning Banner */}
          <div className="bg-amber-50 dark:bg-amber-900/20 p-3 border-b border-amber-100 dark:border-amber-800/30 flex gap-2">
             <AlertTriangle size={16} className="text-amber-600 dark:text-amber-500 shrink-0 mt-0.5" />
             <div className="text-[10px] leading-relaxed text-amber-800 dark:text-amber-200 font-medium">
                Projects are saved in <b>Browser Memory</b>. Clearing cache will delete them. Please download JSON backups regularly.
             </div>
          </div>

          {/* Project List */}
          <div className="max-h-[300px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-200 dark:scrollbar-thumb-gray-700">
             <div className="px-3 py-2 text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Your Projects</div>
             {projects.map((proj) => (
               <div 
                 key={proj.id}
                 className={`group flex items-center justify-between px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer transition-colors border-l-4 ${currentProjectId === proj.id ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-900/10' : 'border-transparent'}`}
                 onClick={() => { onSelectProject(proj.id); setIsOpen(false); }}
               >
                  <div className="overflow-hidden">
                      <h4 className={`text-sm font-bold truncate ${currentProjectId === proj.id ? 'text-indigo-700 dark:text-indigo-400' : 'text-gray-700 dark:text-gray-200'}`}>
                        {proj.name}
                      </h4>
                      <p className="text-[10px] text-gray-400">
                        {formatDate(proj.lastModified)}
                      </p>
                  </div>
                  
                  <button 
                    onClick={(e) => { e.stopPropagation(); onDeleteProject(proj.id); }}
                    className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded opacity-0 group-hover:opacity-100 transition-all"
                    title="Delete Project"
                  >
                    <Trash2 size={14} />
                  </button>
               </div>
             ))}
          </div>

          {/* Footer Actions */}
          <div className="p-2 border-t border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
             <button 
                onClick={() => { onRequestNewProject(); setIsOpen(false); }}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm active:scale-95"
             >
                <Plus size={14} /> New Project
             </button>
          </div>
        </div>
      )}
    </div>
  );
};