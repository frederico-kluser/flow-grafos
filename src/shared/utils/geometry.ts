import { Position, ViewportTransform } from '../types/common';

/**
 * Snaps a value to the nearest grid line.
 */
export const snapToGrid = (value: number, gridSize: number = 20): number => {
  return Math.round(value / gridSize) * gridSize;
};

/**
 * Converts screen/mouse coordinates to graph world coordinates based on viewport.
 */
export const screenToWorld = (
  screenPos: Position,
  transform: ViewportTransform
): Position => {
  return {
    x: (screenPos.x - transform.x) / transform.zoom,
    y: (screenPos.y - transform.y) / transform.zoom,
  };
};
