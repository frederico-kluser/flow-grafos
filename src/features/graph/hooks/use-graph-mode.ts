import { useState, useRef, useCallback } from 'react';
import { EditorMode, NodeData, EdgeData, ViewportTransform } from '../types';
import { generateId } from '../../../shared/utils/id-generator';

interface SessionState {
  nodes: NodeData[];
  edges: EdgeData[];
  viewport: ViewportTransform;
}

interface UseGraphModeProps {
  nodes: NodeData[];
  edges: EdgeData[];
  viewport: ViewportTransform;
  loadGraph: (data: any) => void;
  setTransform: (transform: ViewportTransform) => void;
}

/**
 * Hook responsável por gerenciar a troca de contexto entre Modos (Flow vs MindMap).
 * Mantém o estado da sessão em memória quando o usuário troca de abas.
 */
export const useGraphMode = ({ nodes, edges, viewport, loadGraph, setTransform }: UseGraphModeProps) => {
  const [mode, setMode] = useState<EditorMode>('flow');

  // Memória de sessão para persistir estado ao trocar de abas sem salvar no disco
  const sessionMemory = useRef<{
    flow: SessionState | null;
    mindmap: SessionState | null;
  }>({
    flow: null,
    mindmap: null
  });

  const switchMode = useCallback((targetMode: EditorMode) => {
    if (targetMode === mode) return;

    // 1. Salvar estado atual na memória
    sessionMemory.current[mode] = { nodes, edges, viewport };

    // 2. Tentar recuperar estado anterior do alvo
    if (sessionMemory.current[targetMode]) {
      const stored = sessionMemory.current[targetMode]!;
      
      loadGraph({
        version: "1.0.0",
        metadata: { name: "Switched Mode", createdAt: Date.now(), lastModified: Date.now() },
        viewport: stored.viewport,
        nodes: stored.nodes,
        edges: stored.edges,
        mode: targetMode
      });
      
      setTransform(stored.viewport);
    } else {
      // 3. Inicializar nova sessão se não existir memória
      if (targetMode === 'mindmap') {
        const rootId = generateId();
        const rootNode: NodeData = {
          id: rootId,
          type: 'mindmap_node',
          label: 'Central Topic',
          position: { x: 0, y: 0 },
          width: 256,
          height: 100, // Reduced from 140 to closer match initial render (~105px)
          handles: { top: 1, bottom: 1, left: 1, right: 1 },
          inputs: 0, outputs: 0
        };
        
        const centerView = { x: window.innerWidth/2 - 128, y: window.innerHeight/2 - 50, zoom: 1 };

        loadGraph({
          version: "1.0.0",
          metadata: { name: "New Mind Map", createdAt: Date.now(), lastModified: Date.now() },
          viewport: centerView,
          nodes: [rootNode],
          edges: [],
          mode: targetMode
        });
        setTransform(centerView);
      } else {
        // Fallback para Flow
        const defaultView = { x: 0, y: 0, zoom: 1 };
        loadGraph({
          version: "1.0.0",
          metadata: { name: "New Flow", createdAt: Date.now(), lastModified: Date.now() },
          viewport: defaultView,
          nodes: [],
          edges: [],
          mode: targetMode
        });
        setTransform(defaultView);
      }
    }

    setMode(targetMode);
  }, [mode, nodes, edges, viewport, loadGraph, setTransform]);

  /**
   * Limpa a memória de uma sessão específica.
   * Útil quando carregamos um arquivo externo e queremos descartar o estado anterior daquele modo.
   */
  const clearSessionMemory = useCallback((targetMode: EditorMode) => {
    sessionMemory.current[targetMode] = null;
  }, []);

  /**
   * Salva a sessão atual manualmente (útil antes de upload de arquivo que troca o modo)
   */
  const snapshotSession = useCallback(() => {
    sessionMemory.current[mode] = { nodes, edges, viewport };
  }, [mode, nodes, edges, viewport]);

  return {
    mode,
    setMode, // Uso direto apenas para updates simples sem lógica de troca
    switchMode,
    clearSessionMemory,
    snapshotSession
  };
};