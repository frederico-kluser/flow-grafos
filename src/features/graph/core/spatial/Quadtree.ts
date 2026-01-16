import { Position } from '../../../../shared/types/common';

/**
 * Quadtree data structure for spatial partitioning.
 * Used for:
 * - Barnes-Hut force approximation (O(n log n) instead of O(n²))
 * - Viewport culling
 * - Spatial queries (nearest neighbor, range queries)
 */

export interface Bounds {
  x: number;      // Left edge
  y: number;      // Top edge
  width: number;
  height: number;
}

export interface QuadtreeNode<T> {
  x: number;
  y: number;
  data: T;
}

interface QuadtreeInternalNode<T> {
  bounds: Bounds;
  centerOfMass: Position;
  totalMass: number;
  nodeCount: number;
  body: QuadtreeNode<T> | null;  // Single body if leaf
  children: (QuadtreeInternalNode<T> | null)[];  // NW, NE, SW, SE
  isLeaf: boolean;
}

export class Quadtree<T> {
  private root: QuadtreeInternalNode<T>;
  private theta: number;  // Barnes-Hut accuracy parameter

  constructor(bounds: Bounds, theta: number = 0.8) {
    this.theta = theta;
    this.root = this.createNode(bounds);
  }

  private createNode(bounds: Bounds): QuadtreeInternalNode<T> {
    return {
      bounds,
      centerOfMass: { x: 0, y: 0 },
      totalMass: 0,
      nodeCount: 0,
      body: null,
      children: [null, null, null, null],
      isLeaf: true
    };
  }

  /**
   * Inserts a point into the quadtree.
   */
  insert(point: QuadtreeNode<T>): void {
    this.insertRecursive(this.root, point);
  }

  private insertRecursive(node: QuadtreeInternalNode<T>, point: QuadtreeNode<T>): void {
    // Update center of mass
    const newMass = node.totalMass + 1;
    node.centerOfMass = {
      x: (node.centerOfMass.x * node.totalMass + point.x) / newMass,
      y: (node.centerOfMass.y * node.totalMass + point.y) / newMass
    };
    node.totalMass = newMass;
    node.nodeCount++;

    // Empty node - store the body
    if (node.isLeaf && node.body === null) {
      node.body = point;
      return;
    }

    // Leaf with body - need to subdivide
    if (node.isLeaf && node.body !== null) {
      const existingBody = node.body;
      node.body = null;
      node.isLeaf = false;

      // Reinsert existing body
      const existingQuadrant = this.getQuadrant(node.bounds, existingBody);
      if (node.children[existingQuadrant] === null) {
        node.children[existingQuadrant] = this.createNode(
          this.getChildBounds(node.bounds, existingQuadrant)
        );
      }
      this.insertRecursive(node.children[existingQuadrant]!, existingBody);
    }

    // Internal node - insert into appropriate child
    const quadrant = this.getQuadrant(node.bounds, point);
    if (node.children[quadrant] === null) {
      node.children[quadrant] = this.createNode(
        this.getChildBounds(node.bounds, quadrant)
      );
    }
    this.insertRecursive(node.children[quadrant]!, point);
  }

  /**
   * Returns 0=NW, 1=NE, 2=SW, 3=SE based on which quadrant the point falls into.
   */
  private getQuadrant(bounds: Bounds, point: QuadtreeNode<T>): number {
    const midX = bounds.x + bounds.width / 2;
    const midY = bounds.y + bounds.height / 2;

    const isNorth = point.y < midY;
    const isWest = point.x < midX;

    if (isNorth) {
      return isWest ? 0 : 1;  // NW : NE
    } else {
      return isWest ? 2 : 3;  // SW : SE
    }
  }

  /**
   * Returns bounds for a child quadrant.
   */
  private getChildBounds(parentBounds: Bounds, quadrant: number): Bounds {
    const halfW = parentBounds.width / 2;
    const halfH = parentBounds.height / 2;

    switch (quadrant) {
      case 0: // NW
        return { x: parentBounds.x, y: parentBounds.y, width: halfW, height: halfH };
      case 1: // NE
        return { x: parentBounds.x + halfW, y: parentBounds.y, width: halfW, height: halfH };
      case 2: // SW
        return { x: parentBounds.x, y: parentBounds.y + halfH, width: halfW, height: halfH };
      case 3: // SE
      default:
        return { x: parentBounds.x + halfW, y: parentBounds.y + halfH, width: halfW, height: halfH };
    }
  }

  /**
   * Calculates the total force on a body using Barnes-Hut approximation.
   * If a cell is far enough away (s/d < theta), treat it as a single body.
   */
  calculateForce(
    body: QuadtreeNode<T>,
    repulsionStrength: number,
    minDistance: number = 1
  ): Position {
    return this.calculateForceRecursive(this.root, body, repulsionStrength, minDistance);
  }

  private calculateForceRecursive(
    node: QuadtreeInternalNode<T>,
    body: QuadtreeNode<T>,
    repulsionStrength: number,
    minDistance: number
  ): Position {
    if (node.nodeCount === 0) {
      return { x: 0, y: 0 };
    }

    const dx = node.centerOfMass.x - body.x;
    const dy = node.centerOfMass.y - body.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    // Skip if same body
    if (distance === 0) {
      return { x: 0, y: 0 };
    }

    // Barnes-Hut criterion: s/d < theta
    const size = Math.max(node.bounds.width, node.bounds.height);
    const ratio = size / distance;

    // If far enough or is a leaf, approximate
    if (ratio < this.theta || node.isLeaf) {
      const effectiveDistance = Math.max(distance, minDistance);
      const force = repulsionStrength * node.totalMass / (effectiveDistance * effectiveDistance);

      return {
        x: -(dx / distance) * force,
        y: -(dy / distance) * force
      };
    }

    // Otherwise, recurse into children
    let totalForce: Position = { x: 0, y: 0 };

    for (const child of node.children) {
      if (child !== null) {
        const childForce = this.calculateForceRecursive(child, body, repulsionStrength, minDistance);
        totalForce.x += childForce.x;
        totalForce.y += childForce.y;
      }
    }

    return totalForce;
  }

  /**
   * Range query: returns all points within a rectangular area.
   */
  queryRange(range: Bounds): QuadtreeNode<T>[] {
    const results: QuadtreeNode<T>[] = [];
    this.queryRangeRecursive(this.root, range, results);
    return results;
  }

  private queryRangeRecursive(
    node: QuadtreeInternalNode<T>,
    range: Bounds,
    results: QuadtreeNode<T>[]
  ): void {
    // Check if node bounds intersect with range
    if (!this.boundsIntersect(node.bounds, range)) {
      return;
    }

    // If leaf with body, check if body is in range
    if (node.isLeaf && node.body !== null) {
      if (this.pointInBounds(node.body, range)) {
        results.push(node.body);
      }
      return;
    }

    // Recurse into children
    for (const child of node.children) {
      if (child !== null) {
        this.queryRangeRecursive(child, range, results);
      }
    }
  }

  /**
   * Radius query: returns all points within a circular area.
   */
  queryRadius(center: Position, radius: number): QuadtreeNode<T>[] {
    // First get all in bounding box
    const boundingBox: Bounds = {
      x: center.x - radius,
      y: center.y - radius,
      width: radius * 2,
      height: radius * 2
    };

    const candidates = this.queryRange(boundingBox);

    // Filter to actual circle
    const radiusSq = radius * radius;
    return candidates.filter(point => {
      const dx = point.x - center.x;
      const dy = point.y - center.y;
      return dx * dx + dy * dy <= radiusSq;
    });
  }

  private boundsIntersect(a: Bounds, b: Bounds): boolean {
    return !(
      a.x + a.width < b.x ||
      b.x + b.width < a.x ||
      a.y + a.height < b.y ||
      b.y + b.height < a.y
    );
  }

  private pointInBounds(point: QuadtreeNode<T>, bounds: Bounds): boolean {
    return (
      point.x >= bounds.x &&
      point.x < bounds.x + bounds.width &&
      point.y >= bounds.y &&
      point.y < bounds.y + bounds.height
    );
  }

  /**
   * Clears the quadtree and rebuilds with new points.
   */
  rebuild(points: QuadtreeNode<T>[], bounds?: Bounds): void {
    if (bounds) {
      this.root = this.createNode(bounds);
    } else {
      this.root = this.createNode(this.root.bounds);
    }

    for (const point of points) {
      this.insert(point);
    }
  }

  /**
   * Returns the number of nodes in the tree.
   */
  get size(): number {
    return this.root.nodeCount;
  }
}

/**
 * Creates a quadtree from nodes, using their center positions.
 */
export const createQuadtreeFromNodes = <T extends { position: Position; width: number; height: number }>(
  nodes: T[],
  padding: number = 100,
  theta: number = 0.8
): Quadtree<T> => {
  if (nodes.length === 0) {
    return new Quadtree<T>({ x: 0, y: 0, width: 1000, height: 1000 }, theta);
  }

  // Calculate bounds
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;

  for (const node of nodes) {
    const cx = node.position.x + node.width / 2;
    const cy = node.position.y + node.height / 2;
    minX = Math.min(minX, cx);
    maxX = Math.max(maxX, cx);
    minY = Math.min(minY, cy);
    maxY = Math.max(maxY, cy);
  }

  const bounds: Bounds = {
    x: minX - padding,
    y: minY - padding,
    width: maxX - minX + padding * 2,
    height: maxY - minY + padding * 2
  };

  const qt = new Quadtree<T>(bounds, theta);

  for (const node of nodes) {
    qt.insert({
      x: node.position.x + node.width / 2,
      y: node.position.y + node.height / 2,
      data: node
    });
  }

  return qt;
};
