import { Position } from '../../../../shared/types/common';
import { NodeData, EdgeData } from '../../types';

// --- Configuration ---
export interface ForceDirectedConfig {
  iterations: number;           // Number of simulation iterations
  initialTemperature: number;   // Starting temperature for simulated annealing
  coolingFactor: number;        // Temperature decay per iteration (0.9 - 0.99)
  gravity: number;              // Force pulling nodes toward center
  repulsionStrength: number;    // Strength of repulsive force between nodes
  attractionStrength: number;   // Strength of attractive force for edges
  minDistance: number;          // Minimum distance between nodes
  useBarnesHut: boolean;        // Use Barnes-Hut approximation for large graphs
  barnesHutTheta: number;       // Accuracy parameter (0.5 - 1.0)
}

const DEFAULT_CONFIG: ForceDirectedConfig = {
  iterations: 300,
  initialTemperature: 200,
  coolingFactor: 0.95,
  gravity: 0.1,
  repulsionStrength: 10000,
  attractionStrength: 0.1,
  minDistance: 50,
  useBarnesHut: false,
  barnesHutTheta: 0.8
};

interface LayoutNode {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  dx: number;  // Displacement X
  dy: number;  // Displacement Y
  fixed?: boolean;
}

interface LayoutEdge {
  source: number;  // Index in nodes array
  target: number;
}

/**
 * Calculates the ideal edge length based on canvas size and node count.
 * k = sqrt(area / nodeCount)
 */
const calculateIdealLength = (nodes: LayoutNode[], canvasWidth: number, canvasHeight: number): number => {
  const area = canvasWidth * canvasHeight;
  return Math.sqrt(area / nodes.length) * 0.8;
};

/**
 * Calculates repulsive force between two nodes (Coulomb's Law).
 * f_rep = k² / distance
 */
const calculateRepulsion = (
  nodeA: LayoutNode,
  nodeB: LayoutNode,
  k: number,
  minDist: number
): Position => {
  const dx = nodeB.x - nodeA.x;
  const dy = nodeB.y - nodeA.y;
  let distance = Math.sqrt(dx * dx + dy * dy);

  // Prevent division by zero and overlapping
  distance = Math.max(distance, minDist);

  // Repulsive force magnitude: k² / d
  const force = (k * k) / distance;

  // Normalize and apply
  return {
    x: (dx / distance) * force,
    y: (dy / distance) * force
  };
};

/**
 * Calculates attractive force between connected nodes (Hooke's Law).
 * f_attr = distance² / k
 */
const calculateAttraction = (
  source: LayoutNode,
  target: LayoutNode,
  k: number
): Position => {
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  const distance = Math.sqrt(dx * dx + dy * dy);

  if (distance === 0) return { x: 0, y: 0 };

  // Attractive force magnitude: d² / k
  const force = (distance * distance) / k;

  // Normalize and apply
  return {
    x: (dx / distance) * force,
    y: (dy / distance) * force
  };
};

/**
 * Calculates gravity force pulling nodes toward center.
 */
const calculateGravity = (
  node: LayoutNode,
  centerX: number,
  centerY: number,
  gravity: number
): Position => {
  const dx = centerX - node.x;
  const dy = centerY - node.y;
  const distance = Math.sqrt(dx * dx + dy * dy);

  if (distance === 0) return { x: 0, y: 0 };

  return {
    x: dx * gravity,
    y: dy * gravity
  };
};

/**
 * Fruchterman-Reingold Force-Directed Layout Algorithm.
 * Simulates a physical system where nodes repel each other
 * while edges act as springs pulling connected nodes together.
 */
export const fruchtermanReingold = (
  nodes: NodeData[],
  edges: EdgeData[],
  config: Partial<ForceDirectedConfig> = {}
): NodeData[] => {
  if (nodes.length === 0) return [];
  if (nodes.length === 1) return nodes;

  const cfg = { ...DEFAULT_CONFIG, ...config };

  // Calculate canvas bounds from existing nodes
  const bounds = calculateBounds(nodes);
  const canvasWidth = Math.max(bounds.maxX - bounds.minX, 1000);
  const canvasHeight = Math.max(bounds.maxY - bounds.minY, 800);
  const centerX = (bounds.minX + bounds.maxX) / 2;
  const centerY = (bounds.minY + bounds.maxY) / 2;

  // Initialize layout nodes
  const layoutNodes: LayoutNode[] = nodes.map(n => ({
    id: n.id,
    x: n.position.x + n.width / 2,  // Use center
    y: n.position.y + n.height / 2,
    width: n.width,
    height: n.height,
    dx: 0,
    dy: 0
  }));

  // Create node index map for edge lookup
  const nodeIndexMap = new Map<string, number>();
  layoutNodes.forEach((n, i) => nodeIndexMap.set(n.id, i));

  // Convert edges to layout format
  const layoutEdges: LayoutEdge[] = edges
    .filter(e => nodeIndexMap.has(e.source) && nodeIndexMap.has(e.target))
    .map(e => ({
      source: nodeIndexMap.get(e.source)!,
      target: nodeIndexMap.get(e.target)!
    }));

  // Calculate ideal edge length
  const k = calculateIdealLength(layoutNodes, canvasWidth, canvasHeight);

  let temperature = cfg.initialTemperature;

  // Main simulation loop
  for (let iter = 0; iter < cfg.iterations; iter++) {
    // Reset displacements
    layoutNodes.forEach(n => {
      n.dx = 0;
      n.dy = 0;
    });

    // Calculate repulsive forces (O(n²))
    for (let i = 0; i < layoutNodes.length; i++) {
      for (let j = i + 1; j < layoutNodes.length; j++) {
        const force = calculateRepulsion(layoutNodes[i], layoutNodes[j], k, cfg.minDistance);
        layoutNodes[i].dx -= force.x;
        layoutNodes[i].dy -= force.y;
        layoutNodes[j].dx += force.x;
        layoutNodes[j].dy += force.y;
      }
    }

    // Calculate attractive forces (O(m))
    for (const edge of layoutEdges) {
      const source = layoutNodes[edge.source];
      const target = layoutNodes[edge.target];
      const force = calculateAttraction(source, target, k);

      source.dx += force.x * cfg.attractionStrength;
      source.dy += force.y * cfg.attractionStrength;
      target.dx -= force.x * cfg.attractionStrength;
      target.dy -= force.y * cfg.attractionStrength;
    }

    // Apply gravity
    for (const node of layoutNodes) {
      const gForce = calculateGravity(node, centerX, centerY, cfg.gravity);
      node.dx += gForce.x;
      node.dy += gForce.y;
    }

    // Apply displacements with temperature limiting
    for (const node of layoutNodes) {
      if (node.fixed) continue;

      const displacement = Math.sqrt(node.dx * node.dx + node.dy * node.dy);

      if (displacement > 0) {
        // Limit displacement by temperature
        const cappedDisplacement = Math.min(displacement, temperature);
        node.x += (node.dx / displacement) * cappedDisplacement;
        node.y += (node.dy / displacement) * cappedDisplacement;
      }
    }

    // Cool down
    temperature *= cfg.coolingFactor;

    // Early termination if converged
    if (temperature < 0.1) break;
  }

  // Map back to NodeData format
  return nodes.map((n, i) => ({
    ...n,
    position: {
      x: Math.round(layoutNodes[i].x - n.width / 2),
      y: Math.round(layoutNodes[i].y - n.height / 2)
    }
  }));
};

/**
 * ForceAtlas2 - Improved force-directed algorithm.
 * Better for scale-free networks and cluster detection.
 * Key improvements:
 * - Degree-proportional repulsion
 * - Adaptive local temperature
 * - Gravity prevents disconnected components from drifting
 */
export const forceAtlas2 = (
  nodes: NodeData[],
  edges: EdgeData[],
  config: Partial<ForceDirectedConfig> = {}
): NodeData[] => {
  if (nodes.length === 0) return [];
  if (nodes.length === 1) return nodes;

  const cfg = { ...DEFAULT_CONFIG, ...config };
  cfg.iterations = Math.min(cfg.iterations, 500); // FA2 converges faster

  // Calculate node degrees
  const degreeMap = new Map<string, number>();
  nodes.forEach(n => degreeMap.set(n.id, 0));
  edges.forEach(e => {
    degreeMap.set(e.source, (degreeMap.get(e.source) || 0) + 1);
    degreeMap.set(e.target, (degreeMap.get(e.target) || 0) + 1);
  });

  // Calculate canvas bounds
  const bounds = calculateBounds(nodes);
  const centerX = (bounds.minX + bounds.maxX) / 2;
  const centerY = (bounds.minY + bounds.maxY) / 2;

  // Initialize layout nodes with degree info
  const layoutNodes: (LayoutNode & { degree: number; swinging: number; traction: number })[] =
    nodes.map(n => ({
      id: n.id,
      x: n.position.x + n.width / 2,
      y: n.position.y + n.height / 2,
      width: n.width,
      height: n.height,
      dx: 0,
      dy: 0,
      degree: degreeMap.get(n.id) || 1,
      swinging: 0,
      traction: 0
    }));

  // Node index map
  const nodeIndexMap = new Map<string, number>();
  layoutNodes.forEach((n, i) => nodeIndexMap.set(n.id, i));

  // Convert edges
  const layoutEdges: LayoutEdge[] = edges
    .filter(e => nodeIndexMap.has(e.source) && nodeIndexMap.has(e.target))
    .map(e => ({
      source: nodeIndexMap.get(e.source)!,
      target: nodeIndexMap.get(e.target)!
    }));

  const scalingRatio = 2.0;
  const strongGravity = cfg.gravity > 0;

  // Main loop
  for (let iter = 0; iter < cfg.iterations; iter++) {
    // Reset forces
    layoutNodes.forEach(n => {
      n.dx = 0;
      n.dy = 0;
    });

    // Repulsion (degree-proportional)
    for (let i = 0; i < layoutNodes.length; i++) {
      for (let j = i + 1; j < layoutNodes.length; j++) {
        const nodeA = layoutNodes[i];
        const nodeB = layoutNodes[j];

        const dx = nodeB.x - nodeA.x;
        const dy = nodeB.y - nodeA.y;
        let distance = Math.sqrt(dx * dx + dy * dy);
        distance = Math.max(distance, 1);

        // FA2: Repulsion proportional to degree
        const repulsion = scalingRatio * (nodeA.degree + 1) * (nodeB.degree + 1) / distance;

        const fx = dx / distance * repulsion;
        const fy = dy / distance * repulsion;

        nodeA.dx -= fx;
        nodeA.dy -= fy;
        nodeB.dx += fx;
        nodeB.dy += fy;
      }
    }

    // Attraction
    for (const edge of layoutEdges) {
      const source = layoutNodes[edge.source];
      const target = layoutNodes[edge.target];

      const dx = target.x - source.x;
      const dy = target.y - source.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance > 0) {
        const attraction = distance;
        const fx = dx / distance * attraction;
        const fy = dy / distance * attraction;

        source.dx += fx;
        source.dy += fy;
        target.dx -= fx;
        target.dy -= fy;
      }
    }

    // Gravity
    if (strongGravity) {
      for (const node of layoutNodes) {
        const dx = centerX - node.x;
        const dy = centerY - node.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > 0) {
          const gravity = cfg.gravity * (node.degree + 1);
          node.dx += dx / distance * gravity;
          node.dy += dy / distance * gravity;
        }
      }
    }

    // Apply with adaptive speed
    for (const node of layoutNodes) {
      const forceLength = Math.sqrt(node.dx * node.dx + node.dy * node.dy);

      if (forceLength > 0) {
        // Adaptive speed based on swinging
        const speed = Math.min(1.0, 0.1 / (forceLength + 1));

        node.x += node.dx * speed;
        node.y += node.dy * speed;
      }
    }
  }

  return nodes.map((n, i) => ({
    ...n,
    position: {
      x: Math.round(layoutNodes[i].x - n.width / 2),
      y: Math.round(layoutNodes[i].y - n.height / 2)
    }
  }));
};

/**
 * Calculates bounding box of all nodes.
 */
const calculateBounds = (nodes: NodeData[]): { minX: number; maxX: number; minY: number; maxY: number } => {
  if (nodes.length === 0) {
    return { minX: 0, maxX: 1000, minY: 0, maxY: 800 };
  }

  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;

  for (const node of nodes) {
    minX = Math.min(minX, node.position.x);
    maxX = Math.max(maxX, node.position.x + node.width);
    minY = Math.min(minY, node.position.y);
    maxY = Math.max(maxY, node.position.y + node.height);
  }

  return { minX, maxX, minY, maxY };
};

/**
 * Centers the layout result around a given point.
 */
export const centerLayout = (
  nodes: NodeData[],
  centerX: number = 0,
  centerY: number = 0
): NodeData[] => {
  const bounds = calculateBounds(nodes);
  const currentCenterX = (bounds.minX + bounds.maxX) / 2;
  const currentCenterY = (bounds.minY + bounds.maxY) / 2;

  const offsetX = centerX - currentCenterX;
  const offsetY = centerY - currentCenterY;

  return nodes.map(n => ({
    ...n,
    position: {
      x: Math.round(n.position.x + offsetX),
      y: Math.round(n.position.y + offsetY)
    }
  }));
};
