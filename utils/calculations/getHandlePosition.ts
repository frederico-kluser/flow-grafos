import { NodeData, Position } from '../../types';
import { HANDLE_SPACING } from '../layoutConstants';

/**
 * Calculates the exact absolute world coordinates of a specific handle.
 * Supports Top, Bottom, Left, Right positioning.
 */
export const getHandlePosition = (
  node: NodeData,
  side: 'top' | 'bottom' | 'left' | 'right',
  index: number,
  handleCount: number
): Position => {
  const { position, width, height } = node;
  const { x, y } = position;

  let handleX = 0;
  let handleY = 0;

  if (side === 'left') {
    handleX = x;
    const stackHeight = (handleCount - 1) * HANDLE_SPACING;
    const startY = (y + height / 2) - (stackHeight / 2);
    handleY = startY + (index * HANDLE_SPACING);
  } 
  else if (side === 'right') {
    handleX = x + width;
    const stackHeight = (handleCount - 1) * HANDLE_SPACING;
    const startY = (y + height / 2) - (stackHeight / 2);
    handleY = startY + (index * HANDLE_SPACING);
  }
  else if (side === 'top') {
    handleY = y;
    const stackWidth = (handleCount - 1) * HANDLE_SPACING;
    const startX = (x + width / 2) - (stackWidth / 2);
    handleX = startX + (index * HANDLE_SPACING);
  }
  else if (side === 'bottom') {
    handleY = y + height;
    const stackWidth = (handleCount - 1) * HANDLE_SPACING;
    const startX = (x + width / 2) - (stackWidth / 2);
    handleX = startX + (index * HANDLE_SPACING);
  }

  return { x: handleX, y: handleY };
};