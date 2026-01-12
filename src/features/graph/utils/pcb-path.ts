import { Position } from '../../../shared/types/common';
import { HandleSide } from '../types';

/**
 * Calculates a Manhattan path with 45-degree chamfered corners (PCB Trace style).
 * 
 * Logic:
 * Instead of curves (Q/Bezier), we use straight lines (L) to cut the corners diagonally.
 * This mimics standard 45-degree routing rules in PCB design software.
 */
export const getPCBPath = (
  source: Position,
  target: Position,
  sourceSide: HandleSide,
  targetSide: HandleSide,
  chamferSize: number = 10 
): [string, Position] => {
  
  const { x: sx, y: sy } = source;
  const { x: tx, y: ty } = target;

  const deltaX = tx - sx;
  const deltaY = ty - sy;
  
  // Determine Direction Vectors (-1 or 1)
  const dirX = deltaX >= 0 ? 1 : -1;
  const dirY = deltaY >= 0 ? 1 : -1;

  const centerX = (sx + tx) / 2;
  const centerY = (sy + ty) / 2;
  const center = { x: centerX, y: centerY };

  // If points are very close, just draw a direct line to avoid weird geometry
  if (Math.hypot(deltaX, deltaY) < chamferSize * 2) {
    return [`M ${sx} ${sy} L ${tx} ${ty}`, center];
  }

  let path = "";

  // -------------------------------------------------------------------------
  // Horizontal Flow (Left <-> Right)
  // Used when handles are on the sides (Left/Right)
  // -------------------------------------------------------------------------
  if (sourceSide === 'right' || sourceSide === 'left') {
    const midX = sx + (deltaX / 2);
    
    // Ensure we don't chamfer more than available space
    const safeChamfer = Math.min(
        chamferSize, 
        Math.abs(deltaX) / 2, 
        Math.abs(deltaY) / 2
    );

    if (Math.abs(deltaY) < 5) {
       // Almost straight horizontal line
       path = `M ${sx} ${sy} L ${tx} ${ty}`;
    } else {
       // Horizontal -> Chamfer -> Vertical -> Chamfer -> Horizontal
       // We multiply safeChamfer by dirX/dirY to flip the cut direction based on movement
       
       path = `
         M ${sx} ${sy}
         L ${midX - (safeChamfer * dirX)} ${sy}
         L ${midX} ${sy + (safeChamfer * dirY)}
         L ${midX} ${ty - (safeChamfer * dirY)}
         L ${midX + (safeChamfer * dirX)} ${ty}
         L ${tx} ${ty}
       `;
    }
  } 
  // -------------------------------------------------------------------------
  // Vertical Flow (Top <-> Bottom)
  // Used when handles are Top/Bottom
  // -------------------------------------------------------------------------
  else {
    const midY = sy + (deltaY / 2);
    
    // Ensure we don't chamfer more than available space
    const safeChamfer = Math.min(
        chamferSize, 
        Math.abs(deltaX) / 2, 
        Math.abs(deltaY) / 2
    );

    if (Math.abs(deltaX) < 5) {
        // Almost straight vertical line
        path = `M ${sx} ${sy} L ${tx} ${ty}`;
    } else {
        // Vertical -> Chamfer -> Horizontal -> Chamfer -> Vertical
        
        path = `
          M ${sx} ${sy}
          L ${sx} ${midY - (safeChamfer * dirY)}
          L ${sx + (safeChamfer * dirX)} ${midY}
          L ${tx - (safeChamfer * dirX)} ${midY}
          L ${tx} ${midY + (safeChamfer * dirY)}
          L ${tx} ${ty}
        `;
    }
  }

  return [path, center];
};