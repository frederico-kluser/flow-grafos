import { Position, ViewportTransform } from '../types';

/**
 * Converts screen/mouse coordinates to graph world coordinates based on the current viewport transform.
 *
 * @param {Position} screenPos - The mouse position on the screen (clientX, clientY).
 * @param {ViewportTransform} transform - The current pan/zoom state.
 * @returns {Position} The coordinates in the graph's world space.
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
