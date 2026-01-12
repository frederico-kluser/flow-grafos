import { FlowProject } from '../../features/graph/types';

const DB_NAME = 'FlowGraphDB';
const DB_VERSION = 1;
const STORE_NAME = 'projects';

/**
 * Opens (and upgrades if necessary) the IndexedDB database.
 */
const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = (event) => {
      resolve((event.target as IDBOpenDBRequest).result);
    };

    request.onerror = (event) => {
      reject((event.target as IDBOpenDBRequest).error);
    };
  });
};

export interface ProjectMetadata {
  id: string;
  name: string;
  lastModified: number;
}

/**
 * Lists all available projects (Metadata only).
 */
export const getProjectList = async (): Promise<ProjectMetadata[]> => {
  try {
    const db = await openDB();
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();

    return new Promise((resolve, reject) => {
      request.onsuccess = () => {
        const projects = request.result as FlowProject[];
        // Map to lightweight metadata
        const metadata = projects.map(p => ({
          id: p.id,
          name: p.metadata.name,
          lastModified: p.metadata.lastModified
        })).sort((a, b) => b.lastModified - a.lastModified);
        
        resolve(metadata);
      };
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    console.error('Failed to list projects:', error);
    return [];
  }
};

/**
 * Saves the current project state to IndexedDB.
 */
export const saveProjectToDB = async (project: FlowProject): Promise<void> => {
  try {
    const db = await openDB();
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    
    // Use the project ID as the key
    store.put(project, project.id);
    
    return new Promise((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  } catch (error) {
    console.error('Failed to save to IndexedDB:', error);
  }
};

/**
 * Loads a specific project by ID.
 */
export const loadProjectFromDB = async (projectId: string): Promise<FlowProject | null> => {
  try {
    const db = await openDB();
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(projectId);

    return new Promise((resolve, reject) => {
      request.onsuccess = () => {
        resolve(request.result as FlowProject | null);
      };
      request.onerror = () => {
        reject(request.error);
      };
    });
  } catch (error) {
    console.error('Failed to load from IndexedDB:', error);
    return null;
  }
};

/**
 * Deletes a project by ID.
 */
export const deleteProjectFromDB = async (projectId: string): Promise<void> => {
  try {
    const db = await openDB();
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.delete(projectId);

    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    console.error('Failed to delete project:', error);
  }
};

/**
 * Legacy Migration: Checks for old single-save key and migrates it if found.
 */
export const migrateLegacySave = async (): Promise<FlowProject | null> => {
  try {
    const db = await openDB();
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get('autosave_session'); // The old key

    return new Promise((resolve) => {
      request.onsuccess = () => {
        const oldData = request.result;
        if (oldData && !oldData.id) {
           // It's legacy data. Give it an ID and save it properly.
           const newData = { ...oldData, id: 'default-legacy' };
           store.put(newData, 'default-legacy');
           store.delete('autosave_session'); // Clean up
           resolve(newData);
        } else {
           resolve(null);
        }
      };
      request.onerror = () => resolve(null);
    });
  } catch (e) {
    return null;
  }
};