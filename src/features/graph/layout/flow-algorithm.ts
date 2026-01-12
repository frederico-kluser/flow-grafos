import { NodeData, EdgeData } from '../types';
import { NODE_WIDTH } from '../../../shared/constants/layout';

const FLOW_HORIZONTAL_PITCH = 300; 
const FLOW_VERTICAL_PITCH = 180;   

/**
 * Calculates standard layered layout (Left-to-Right).
 */
export const calculateFlowLayout = (nodes: NodeData[], edges: EdgeData[]): NodeData[] => {
  const adj: Record<string, string[]> = {};
  const revAdj: Record<string, string[]> = {};
  const inDegree: Record<string, number> = {};
  
  nodes.forEach(n => { adj[n.id] = []; revAdj[n.id] = []; inDegree[n.id] = 0; });
  edges.forEach(e => {
    if (adj[e.source] !== undefined && adj[e.target] !== undefined && e.source !== e.target) {
      adj[e.source].push(e.target); revAdj[e.target].push(e.source); inDegree[e.target]++;
    }
  });

  // Layer Assignment (Longest Path)
  const layers: string[][] = [];
  const visited = new Set<string>();
  let queue = nodes.filter(n => inDegree[n.id] === 0).map(n => n.id);
  let loopGuard = 0;

  while (visited.size < nodes.length && loopGuard < nodes.length * 2) {
    loopGuard++;
    if (queue.length === 0) {
        const unvisited = nodes.filter(n => !visited.has(n.id));
        if (unvisited.length === 0) break;
        unvisited.sort((a, b) => inDegree[a.id] - inDegree[b.id]);
        if (unvisited[0]) queue.push(unvisited[0].id);
    }

    const currentLayer = [...queue];
    layers.push(currentLayer);
    const nextQueue: string[] = [];

    currentLayer.forEach(nodeId => {
      visited.add(nodeId);
      const children = adj[nodeId] || [];
      children.forEach(childId => {
        inDegree[childId]--;
        if (inDegree[childId] <= 0 && !visited.has(childId) && !nextQueue.includes(childId)) {
          nextQueue.push(childId);
        }
      });
    });
    queue = nextQueue;
  }

  // Crossing Minimization (Barycenter)
  for (let it = 0; it < 8; it++) {
      // Forward
      for (let i = 1; i < layers.length; i++) {
          const layer = layers[i];
          const prevLayer = layers[i-1];
          const weighted = layer.map((id, idx) => {
              const parents = revAdj[id].filter(p => prevLayer.includes(p));
              if (parents.length === 0) return { id, w: idx };
              const sum = parents.reduce((s, p) => s + prevLayer.indexOf(p), 0);
              return { id, w: sum / parents.length };
          });
          weighted.sort((a, b) => a.w - b.w);
          layers[i] = weighted.map(n => n.id);
      }
  }

  // Coordinate Assignment
  const newPositions: Record<string, { x: number, y: number }> = {};
  const layerWidth = NODE_WIDTH + FLOW_HORIZONTAL_PITCH;

  layers.forEach((layerNodes, layerIdx) => {
    const layerHeight = layerNodes.reduce((acc, nid) => {
        const n = nodes.find(x => x.id === nid);
        return acc + Math.max(n?.height || 100, 100) + FLOW_VERTICAL_PITCH;
    }, 0);

    let currentY = -(layerHeight / 2);

    layerNodes.forEach(nid => {
      const n = nodes.find(x => x.id === nid);
      if (!n) return;
      const h = Math.max(n.height || 100, 100);
      newPositions[nid] = { x: layerIdx * layerWidth, y: currentY };
      currentY += h + FLOW_VERTICAL_PITCH;
    });
  });

  return nodes.map(n => newPositions[n.id] ? { ...n, position: newPositions[n.id] } : n);
};