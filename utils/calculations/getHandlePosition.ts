import { NodeData, Position } from '../../types';
import { HANDLE_SPACING } from '../layoutConstants';

/**
 * Calculates the exact absolute world coordinates of a specific handle.
 * 
 * Algorithm:
 * Centers the handles vertically relative to the entire node height.
 * 
 * @param node - The node data object containing position and dimensions.
 * @param type - 'source' (output/right) or 'target' (input/left).
 * @param index - The index of the handle (0-based).
 * @returns {Position} The calculated {x, y} coordinates.
 */
export const getHandlePosition = (
  node: NodeData,
  type: 'source' | 'target',
  index: number
): Position => {
  const { position, width, height } = node;
  const { x, y } = position;

  // X Coordinate: Left edge for inputs, Right edge for outputs
  const handleX = type === 'target' ? x : x + width;

  // Determine handle count based on type
  const handleCount = type === 'target' ? node.inputs : node.outputs;

  // Calculate Center Y of the node
  const centerY = y + (height / 2);

  // Calculate the total height of the handle stack
  const stackHeight = (handleCount - 1) * HANDLE_SPACING;

  // Determine the starting Y position (top handle)
  // This places the center of the stack at the center of the node
  const startY = centerY - (stackHeight / 2);

  // Calculate Y for the specific index
  const handleY = startY + (index * HANDLE_SPACING);

  return { x: handleX, y: handleY };
};