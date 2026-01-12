import { NodeData, HandleSide } from '../types';
import { Position } from '../../../shared/types/common';

const HANDLE_SPACING = 30;

/**
 * Calculates the exact absolute world coordinates of a specific handle.
 * Pure function relying only on node geometry.
 */
export const getHandlePosition = (
  node: NodeData,
  side: HandleSide,
  index: number,
  handleCount: number
): Position => {
  const { position, width, height } = node;
  const { x, y } = position;

  let handleX = 0;
  let handleY = 0;

  // Calculate stack centering offsets
  const stackSize = (handleCount - 1) * HANDLE_SPACING;

  switch (side) {
    case 'left':
      handleX = x;
      handleY = (y + height / 2) - (stackSize / 2) + (index * HANDLE_SPACING);
      break;
    case 'right':
      handleX = x + width;
      handleY = (y + height / 2) - (stackSize / 2) + (index * HANDLE_SPACING);
      break;
    case 'top':
      handleY = y;
      handleX = (x + width / 2) - (stackSize / 2) + (index * HANDLE_SPACING);
      break;
    case 'bottom':
      handleY = y + height;
      handleX = (x + width / 2) - (stackSize / 2) + (index * HANDLE_SPACING);
      break;
  }

  return { x: handleX, y: handleY };
};
