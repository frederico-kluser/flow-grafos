
import { useState, useEffect, useCallback } from 'react';
import { NodeData, EdgeData, FlowProject, ViewportTransform } from '../types';
import { saveProjectToDB, loadProjectFromDB } from '../../../shared/utils/persistence';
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
 * 
 * @returns State and handlers for persistence operations.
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

  // --- INITIAL LOAD ---
  useEffect(() => {
    const init = async () => {
      const savedProject = await loadProjectFromDB();
      
      if (savedProject) {
        loadGraph(savedProject);
        setTransform(savedProject.viewport);
        // Note: Background color restore usually handled by parent state setter passed in, 
        // or we return it here. For now, we assume parent handles the visual state update 
        // if we passed a callback, but to keep this hook focused, we rely on the data load.
      } else {
        // Initialize Default Mind Map
        const nodeW = 256;
        const nodeH = 100;
        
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

        loadGraph({
          version: "1.0.0",
          metadata: { name: "New Mind Map", createdAt: Date.now(), lastModified: Date.now() },
          viewport: initialView,
          nodes: [rootNode],
          edges: [],
          mode: 'mindmap'
        });
        setTransform(initialView);
      }
      setIsLoaded(true);
    };
    
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run once on mount

  // --- AUTO SAVE ---
  useEffect(() => {
    if (!isLoaded) return; 

    const saveData = async () => {
      setIsSaving(true);
      const project: FlowProject = {
        version: "1.0.0",
        metadata: { name: "AutoSave", createdAt: Date.now(), lastModified: Date.now() },
        viewport: transform,
        nodes,
        edges,
        mode,
        config: { backgroundColor: customBgColor }
      };
      
      await saveProjectToDB(project);
      
      // Artificial delay for visual feedback
      setTimeout(() => setIsSaving(false), 500);
    };

    const debounce = setTimeout(saveData, 1000); 
    return () => clearTimeout(debounce);

  }, [nodes, edges, transform, isLoaded, customBgColor, mode]);

  // --- MANUAL EXPORT ---
  const handleDownload = useCallback(() => {
    const project: FlowProject = {
      version: "1.0.0",
      metadata: { name: "Mind Map Project", createdAt: Date.now(), lastModified: Date.now() },
      viewport: transform, 
      nodes, 
      edges, 
      mode,
      config: { backgroundColor: customBgColor }
    };
    
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(project, null, 2));
    const a = document.createElement('a');
    a.href = dataStr;
    a.download = `mindmap-${generateId()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }, [nodes, edges, transform, customBgColor, mode]);

  return { isLoaded, isSaving, handleDownload };
};
