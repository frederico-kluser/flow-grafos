import { useState, useEffect, useCallback } from 'react';
import { NodeData, EdgeData, FlowProject, ViewportTransform } from '../types';
import { 
  saveProjectToDB, 
  loadProjectFromDB, 
  getProjectList, 
  deleteProjectFromDB, 
  migrateLegacySave,
  ProjectMetadata 
} from '../../../shared/utils/persistence';
import { generateId } from '../../../shared/utils/id-generator';

interface UseGraphPersistenceProps {
  nodes: NodeData[];
  edges: EdgeData[];
  transform: ViewportTransform;
  mode: 'mindmap'; // Currently enforced mode
  loadGraph: (project: FlowProject) => void;
  setTransform: (transform: ViewportTransform) => void;
  customBgColor: string | null;
}

/**
 * Manages the lifecycle of project data: Initial loading, Auto-saving, and Manual Import/Export.
 * Now supports Multiple Projects.
 */
export const useGraphPersistence = ({
  nodes,
  edges,
  transform,
  mode,
  loadGraph,
  setTransform,
  customBgColor
}: UseGraphPersistenceProps) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  // Project Management State
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [currentProjectName, setCurrentProjectName] = useState<string>('Untitled');
  const [projectsList, setProjectsList] = useState<ProjectMetadata[]>([]);

  // Refresh list helper
  const refreshProjectList = useCallback(async () => {
    const list = await getProjectList();
    setProjectsList(list);
  }, []);

  // --- INITIAL LOAD ---
  useEffect(() => {
    const init = async () => {
      // 1. Migrate legacy data if exists
      await migrateLegacySave();

      // 2. Fetch list
      const list = await getProjectList();
      setProjectsList(list);

      // 3. Determine which project to load
      let projectToLoad: FlowProject | null = null;

      if (list.length > 0) {
        // Load the most recently modified project
        const recent = list[0];
        projectToLoad = await loadProjectFromDB(recent.id);
      } 
      
      if (projectToLoad) {
        loadProjectIntoState(projectToLoad);
      } else {
        // No projects exist, create default empty project for Tutorial Flow
        createNewProject('My First Mind Map', true, true);
      }
      
      setIsLoaded(true);
    };
    
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); 

  // Helper to apply loaded data to state
  const loadProjectIntoState = (project: FlowProject) => {
    setCurrentProjectId(project.id);
    setCurrentProjectName(project.metadata.name);
    loadGraph(project);
    setTransform(project.viewport);
  };

  // --- CREATE NEW PROJECT ---
  const createNewProject = useCallback(async (customName?: string, isInitial = false, isEmpty = false) => {
    const nodeW = 256;
    const nodeH = 100;
    const newId = generateId();
    const name = customName || `Mind Map ${new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`;

    const rootNode: NodeData = {
        id: 'root',
        type: 'mindmap_node',
        label: 'Central Topic',
        position: { x: 0, y: 0 },
        width: nodeW,
        height: nodeH,
        handles: { top: 1, bottom: 1, left: 1, right: 1 },
        inputs: 0, outputs: 0,
        color: '#6366f1'
    };

    const initialView = { 
        x: (window.innerWidth / 2) - (nodeW / 2), 
        y: (window.innerHeight / 2) - (nodeH / 2), 
        zoom: 1 
    };

    const newProject: FlowProject = {
      id: newId,
      version: "1.0.0",
      metadata: { name: name, createdAt: Date.now(), lastModified: Date.now() },
      viewport: initialView,
      nodes: isEmpty ? [] : [rootNode],
      edges: [],
      mode: 'mindmap'
    };

    // Save immediately so it appears in list
    await saveProjectToDB(newProject);
    await refreshProjectList();

    // Apply state
    loadProjectIntoState(newProject);
    if (!isInitial) setTransform(initialView);

  }, [loadGraph, setTransform, refreshProjectList]);

  // --- RENAME PROJECT ---
  const renameProject = useCallback(async (id: string, newName: string) => {
    setCurrentProjectName(newName);
    // Force a save immediately with the new name
    if (id === currentProjectId) {
       const project: FlowProject = {
        id: currentProjectId,
        version: "1.0.0",
        metadata: { name: newName, createdAt: Date.now(), lastModified: Date.now() },
        viewport: transform,
        nodes,
        edges,
        mode,
        config: { backgroundColor: customBgColor }
      };
      await saveProjectToDB(project);
      await refreshProjectList();
    }
  }, [currentProjectId, transform, nodes, edges, mode, customBgColor, refreshProjectList]);

  // --- SWITCH PROJECT ---
  const handleSelectProject = useCallback(async (id: string) => {
    setIsLoaded(false); // Show loading state if we had a spinner
    const project = await loadProjectFromDB(id);
    if (project) {
        loadProjectIntoState(project);
    }
    setIsLoaded(true);
  }, [loadGraph, setTransform]);

  // --- DELETE PROJECT ---
  const handleDeleteProject = useCallback(async (id: string) => {
    await deleteProjectFromDB(id);
    await refreshProjectList();
    
    // If we deleted the current project, switch to another or create new
    if (id === currentProjectId) {
       const list = await getProjectList(); // Get fresh list
       if (list.length > 0) {
         handleSelectProject(list[0].id);
       } else {
         createNewProject('New Project');
       }
    }
  }, [currentProjectId, refreshProjectList, handleSelectProject, createNewProject]);

  // --- AUTO SAVE ---
  useEffect(() => {
    if (!isLoaded || !currentProjectId) return; 

    const saveData = async () => {
      setIsSaving(true);
      
      const project: FlowProject = {
        id: currentProjectId,
        version: "1.0.0",
        metadata: { name: currentProjectName, createdAt: Date.now(), lastModified: Date.now() }, // Update Modified
        viewport: transform,
        nodes,
        edges,
        mode,
        config: { backgroundColor: customBgColor }
      };
      
      await saveProjectToDB(project);
      await refreshProjectList(); // Refresh list to update timestamps/names
      
      // Artificial delay for visual feedback
      setTimeout(() => setIsSaving(false), 500);
    };

    const debounce = setTimeout(saveData, 1000); 
    return () => clearTimeout(debounce);

  }, [nodes, edges, transform, isLoaded, customBgColor, mode, currentProjectId, currentProjectName, refreshProjectList]);

  // --- MANUAL EXPORT ---
  const handleDownload = useCallback(() => {
    const project: FlowProject = {
      id: currentProjectId || generateId(),
      version: "1.0.0",
      metadata: { name: currentProjectName, createdAt: Date.now(), lastModified: Date.now() },
      viewport: transform, 
      nodes, 
      edges, 
      mode,
      config: { backgroundColor: customBgColor }
    };
    
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(project, null, 2));
    const a = document.createElement('a');
    a.href = dataStr;
    a.download = `${currentProjectName.replace(/\s+/g, '_')}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }, [nodes, edges, transform, customBgColor, mode, currentProjectId, currentProjectName]);

  return { 
    isLoaded, 
    isSaving, 
    handleDownload,
    
    // Project Manager Data
    currentProjectId,
    currentProjectName,
    projectsList,
    createNewProject,
    renameProject,
    handleSelectProject,
    handleDeleteProject
  };
};