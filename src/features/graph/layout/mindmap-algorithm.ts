import { NodeData, EdgeData } from '../types';
import { NODE_WIDTH } from '../../../shared/constants/layout';
import { Position } from '../../../shared/types/common';

// --- Configuration ---
const HORIZONTAL_GAP = 200; // Distância X entre pai e filho
const VERTICAL_GAP = 20;    // Distância Y mínima entre irmãos
const NODE_HEIGHT = 100;    // Altura base estimada

interface TreeNode {
  id: string;
  data: NodeData;
  children: TreeNode[];
  width: number;
  height: number;
  // Dimensões totais da sub-árvore
  treeHeight: number; 
  treeWidth: number;
  // Posição final calculada
  x: number;
  y: number;
  // Lado preservado (baseado na posição original)
  quadrant: 'right' | 'left' | 'top' | 'bottom';
}

/**
 * Utility: Check bounding box collision between two distinct rects.
 */
export const checkNodeCollision = (
  posA: Position, sizeA: {w:number, h:number}, 
  posB: Position, sizeB: {w:number, h:number}, 
  buffer = 30
) => {
  return (
    Math.abs(posA.x - posB.x) < (sizeA.w/2 + sizeB.w/2 + buffer) &&
    Math.abs(posA.y - posB.y) < (sizeA.h/2 + sizeB.h/2 + buffer)
  );
};

/**
 * Smart Position Finder:
 * Procura o espaço livre mais próximo da posição ideal sem sobrepor ninguém.
 */
export const findSmartPosition = (
  allNodes: NodeData[],
  parent: NodeData,
  side: 'left'|'right'|'top'|'bottom'
): Position => {
  const dirX = side === 'left' ? -1 : (side === 'right' ? 1 : 0);
  const dirY = side === 'top' ? -1 : (side === 'bottom' ? 1 : 0);

  // Ponto de partida ideal
  const startX = parent.position.x + (dirX * (NODE_WIDTH + 100));
  const startY = parent.position.y + (dirY * (NODE_HEIGHT + 100));

  let candidate: Position = { x: startX, y: startY };
  
  // Se for top/bottom, alinhamos o X com o pai inicialmente
  if (dirX === 0) candidate.x = parent.position.x;
  // Se for left/right, alinhamos o Y com o pai inicialmente
  if (dirY === 0) candidate.y = parent.position.y;

  let attempts = 0;
  const step = 60; // Pixels para pular a cada tentativa

  // Loop de busca em espiral/linear
  while (attempts < 100) {
    const hasCollision = allNodes.some(n => 
      checkNodeCollision(
        candidate, { w: NODE_WIDTH, h: NODE_HEIGHT },
        n.position, { w: n.width, h: n.height }
      )
    );

    if (!hasCollision) return candidate;

    // Estratégia de Deslocamento:
    // Se estamos adicionando na direita/esquerda, tentamos mover para baixo/cima
    // Se estamos adicionando topo/baixo, tentamos mover para direita/esquerda
    const sign = attempts % 2 === 0 ? 1 : -1;
    const multiplier = Math.ceil((attempts + 1) / 2);

    if (side === 'left' || side === 'right') {
        candidate.y = startY + (step * multiplier * sign);
    } else {
        candidate.x = startX + (step * multiplier * sign);
    }

    attempts++;
  }
  
  return candidate;
};

/**
 * Main Layout Algorithm
 * Preserves the user's directional intent (Left vs Right branches)
 * but re-packs them tightly to prevent overlap.
 */
export const calculateMindMapLayout = (nodes: NodeData[], edges: EdgeData[]): NodeData[] => {
  if (nodes.length === 0) return [];

  const nodeMap = new Map<string, TreeNode>();
  const parentMap = new Map<string, string>();

  // 1. Initialize Tree Nodes
  nodes.forEach(n => {
    nodeMap.set(n.id, {
      id: n.id,
      data: n,
      children: [],
      width: n.width || NODE_WIDTH,
      height: n.height || NODE_HEIGHT,
      treeHeight: 0,
      treeWidth: 0,
      x: n.position.x,
      y: n.position.y,
      quadrant: 'right' // Default, will be resolved later
    });
  });

  // 2. Build Hierarchy & Determine Quadrants based on CURRENT positions
  edges.forEach(e => {
    const parent = nodeMap.get(e.source);
    const child = nodeMap.get(e.target);
    if (parent && child) {
      parent.children.push(child);
      parentMap.set(child.id, parent.id);

      // --- DIRECTION PRESERVATION LOGIC ---
      // Determine existing angle to respect user intent
      const dx = child.x - parent.x;
      const dy = child.y - parent.y;
      
      // Use explicit handle side if available, otherwise geometry
      if (e.sourceHandleSide) {
         child.quadrant = e.sourceHandleSide;
      } else {
         if (Math.abs(dx) > Math.abs(dy)) {
             child.quadrant = dx > 0 ? 'right' : 'left';
         } else {
             child.quadrant = dy > 0 ? 'bottom' : 'top';
         }
      }
    }
  });

  // 3. Identify Roots
  const roots = Array.from(nodeMap.values()).filter(n => !parentMap.has(n.id));
  const layoutRoots = roots.length > 0 ? roots : [nodeMap.values().next().value];

  // --- RECURSIVE LAYOUT ENGINE ---

  // Passo A: Calcular dimensões da sub-árvore (Bottom-Up)
  const computeTreeMetrics = (node: TreeNode, isVerticalStack: boolean) => {
    if (node.children.length === 0) {
      node.treeHeight = node.height + VERTICAL_GAP;
      node.treeWidth = node.width + HORIZONTAL_GAP;
      return;
    }

    // Recurse
    node.children.forEach(c => computeTreeMetrics(c, isVerticalStack));

    if (isVerticalStack) {
      // Stack children vertically (for Left/Right branches)
      const childrenTotalHeight = node.children.reduce((acc, c) => acc + c.treeHeight, 0);
      node.treeHeight = Math.max(node.height + VERTICAL_GAP, childrenTotalHeight);
      
      const maxChildWidth = Math.max(...node.children.map(c => c.treeWidth));
      node.treeWidth = node.width + HORIZONTAL_GAP + maxChildWidth;
    } else {
      // Stack children horizontally (for Top/Bottom branches - simpler logic)
      const childrenTotalWidth = node.children.reduce((acc, c) => acc + c.treeWidth, 0);
      node.treeWidth = Math.max(node.width + HORIZONTAL_GAP, childrenTotalWidth);
      node.treeHeight = node.height + VERTICAL_GAP + Math.max(...node.children.map(c => c.treeHeight));
    }
  };

  // Passo B: Atribuir Posições (Top-Down)
  const assignPositions = (node: TreeNode, x: number, y: number, quadrant: 'right'|'left'|'top'|'bottom') => {
    node.x = x;
    node.y = y;

    if (node.children.length === 0) return;

    // Filtrar filhos que pertencem a este "fluxo" (o nó raiz pode ter filhos em 4 direções)
    // Para nós não-raiz, assumimos que todos os filhos seguem a mesma direção do fluxo
    // Mas o algoritmo de metrics já considerou todos.
    
    // Sort children by Y to keep visual order roughly consistent? 
    // No, strictly relying on tree structure is safer to avoid jumping.
    
    if (quadrant === 'right' || quadrant === 'left') {
        const dir = quadrant === 'right' ? 1 : -1;
        const totalHeight = node.children.reduce((acc, c) => acc + c.treeHeight, 0);
        let startY = y - (totalHeight / 2);

        node.children.forEach(child => {
            // Center child vertically within its allocated slot
            const childCenterY = startY + (child.treeHeight / 2);
            
            // X position is simple: Parent X + Gap
            const childX = x + (dir * (node.width/2 + HORIZONTAL_GAP + child.width/2));
            
            assignPositions(child, childX, childCenterY, quadrant);
            startY += child.treeHeight;
        });
    } 
    else { // Top / Bottom
        const dir = quadrant === 'bottom' ? 1 : -1;
        const totalWidth = node.children.reduce((acc, c) => acc + c.treeWidth, 0);
        let startX = x - (totalWidth / 2);

        node.children.forEach(child => {
             const childCenterX = startX + (child.treeWidth / 2);
             const childY = y + (dir * (node.height/2 + 100 + child.height/2));
             
             assignPositions(child, childCenterX, childY, quadrant);
             startX += child.treeWidth;
        });
    }
  };

  // --- EXECUTE ---
  let globalYOffset = 0;

  layoutRoots.forEach(root => {
    // Separate children by quadrant preference
    const rightBranch = root.children.filter(c => c.quadrant === 'right');
    const leftBranch = root.children.filter(c => c.quadrant === 'left');
    const bottomBranch = root.children.filter(c => c.quadrant === 'bottom');
    const topBranch = root.children.filter(c => c.quadrant === 'top');

    // Root coordinates (preserve Y if single root to prevent jumping, else stack)
    const rootX = root.data.position.x; // Preserve X usually
    const rootY = layoutRoots.length > 1 ? globalYOffset : root.data.position.y;

    root.x = rootX;
    root.y = rootY;

    // Layout Branches
    if (rightBranch.length > 0) {
        // Create a virtual container for the branch metrics
        const dummyNode: TreeNode = { ...root, children: rightBranch, height: 0, treeHeight: 0 };
        computeTreeMetrics(dummyNode, true);
        
        let startY = root.y - (dummyNode.treeHeight / 2);
        rightBranch.forEach(child => {
            const childY = startY + (child.treeHeight / 2);
            const childX = root.x + (root.width/2 + HORIZONTAL_GAP + child.width/2);
            assignPositions(child, childX, childY, 'right');
            startY += child.treeHeight;
        });
    }

    if (leftBranch.length > 0) {
        const dummyNode: TreeNode = { ...root, children: leftBranch, height: 0, treeHeight: 0 };
        computeTreeMetrics(dummyNode, true);
        
        let startY = root.y - (dummyNode.treeHeight / 2);
        leftBranch.forEach(child => {
            const childY = startY + (child.treeHeight / 2);
            const childX = root.x - (root.width/2 + HORIZONTAL_GAP + child.width/2);
            assignPositions(child, childX, childY, 'left');
            startY += child.treeHeight;
        });
    }

    // Top/Bottom are simpler in this implementation
    if (bottomBranch.length > 0) {
        const dummyNode = { ...root, children: bottomBranch, width: 0, treeWidth: 0 };
        computeTreeMetrics(dummyNode, false);
        let startX = root.x - (dummyNode.treeWidth / 2);
        bottomBranch.forEach(child => {
            const childX = startX + (child.treeWidth / 2);
            const childY = root.y + (root.height/2 + 100 + child.height/2);
            assignPositions(child, childX, childY, 'bottom');
            startX += child.treeWidth;
        });
    }

    if (topBranch.length > 0) {
         const dummyNode = { ...root, children: topBranch, width: 0, treeWidth: 0 };
         computeTreeMetrics(dummyNode, false);
         let startX = root.x - (dummyNode.treeWidth / 2);
         topBranch.forEach(child => {
             const childX = startX + (child.treeWidth / 2);
             const childY = root.y - (root.height/2 + 100 + child.height/2);
             assignPositions(child, childX, childY, 'top');
             startX += child.treeWidth;
         });
    }
    
    // Update offset for next disconnected root
    const maxH = Math.max(root.treeHeight, 500);
    globalYOffset += maxH;
  });

  // Apply positions back to NodeData
  const newPositions = new Map<string, Position>();
  const collect = (n: TreeNode) => {
    newPositions.set(n.id, { x: n.x, y: n.y });
    n.children.forEach(collect);
  };
  
  layoutRoots.forEach(r => {
      newPositions.set(r.id, { x: r.x, y: r.y });
      r.children.forEach(collect); // Important: Collect all descendants
  });

  // If a node was unreachable (orphan not in roots list?), keep it as is
  return nodes.map(n => {
    const pos = newPositions.get(n.id);
    return pos ? { ...n, position: pos } : n;
  });
};