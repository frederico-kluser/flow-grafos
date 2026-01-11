/**
 * Snaps a value to the nearest grid line.
 *
 * @param {number} value - The raw coordinate value.
 * @param {number} [gridSize=20] - The size of the grid cells.
 * @returns {number} The snapped value.
 */
export const snapToGrid = (value: number, gridSize: number = 20): number => {
  return Math.round(value / gridSize) * gridSize;
};
