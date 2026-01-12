import { Position } from '../../../shared/types/common';
import { HandleSide } from '../types';

/**
 * Calculates a Manhattan path with 45-degree chamfered corners (PCB Trace style).
 * Includes "Obstacle Avoidance" logic for backward/loopback connections.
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
  
  const dirX = deltaX >= 0 ? 1 : -1;
  const dirY = deltaY >= 0 ? 1 : -1;

  // Simple center point (approximate for label placement)
  const center = { x: (sx + tx) / 2, y: (sy + ty) / 2 };

  // --- COLLISION AVOIDANCE CONSTANTS ---
  const SAFE_EXIT_DIST = 40;  // How far to travel out from handle before turning
  const DETOUR_HEIGHT = 80;   // Vertical spacing for detours
  
  let path = "";

  // -------------------------------------------------------------------------
  // SCENARIO 1: Horizontal Handles (Standard Flow)
  // Source is Right/Left, Target is Right/Left
  // -------------------------------------------------------------------------
  if ((sourceSide === 'right' || sourceSide === 'left') && (targetSide === 'left' || targetSide === 'right')) {
    
    // Check for "Backwards" condition where a straight line would cut through nodes
    // e.g., Source Right -> Target Left, but Target X < Source X
    const isBackwards = (sourceSide === 'right' && deltaX < SAFE_EXIT_DIST * 2) ||
                        (sourceSide === 'left' && deltaX > -SAFE_EXIT_DIST * 2);

    if (isBackwards) {
      // --- U-TURN STRATEGY ---
      // 1. Exit handle
      // 2. Vertical detour (up or down depending on relative Y)
      // 3. Travel back past target
      // 4. Align Y
      // 5. Enter target

      const exitX = sx + (sourceSide === 'right' ? SAFE_EXIT_DIST : -SAFE_EXIT_DIST);
      const entryX = tx + (targetSide === 'right' ? SAFE_EXIT_DIST : -SAFE_EXIT_DIST);
      
      // Determine detour Y level
      // If target is below source, go down. If above, go up.
      // If roughly equal, force down.
      const midY = sy + (deltaY / 2);
      const detourY = Math.abs(deltaY) < 40 
          ? sy + DETOUR_HEIGHT 
          : midY;

      path = `
        M ${sx} ${sy}
        L ${exitX} ${sy}
        L ${exitX} ${detourY}
        L ${entryX} ${detourY}
        L ${entryX} ${ty}
        L ${tx} ${ty}
      `;

    } else {
      // --- STANDARD Z-SHAPE ---
      const midX = sx + (deltaX / 2);
      
      // Basic Chamfer logic
      const safeChamfer = Math.min(chamferSize, Math.abs(deltaX) / 2, Math.abs(deltaY) / 2);

      if (Math.abs(deltaY) < 5) {
         // Straight line
         path = `M ${sx} ${sy} L ${tx} ${ty}`;
      } else {
         // Horizontal -> Chamfer -> Vertical -> Chamfer -> Horizontal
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
  } 
  // -------------------------------------------------------------------------
  // SCENARIO 2: Vertical Handles (Mind Map Top/Bottom)
  // -------------------------------------------------------------------------
  else if ((sourceSide === 'top' || sourceSide === 'bottom') && (targetSide === 'top' || targetSide === 'bottom')) {
     // Similar Logic for Vertical U-Turns could be added here if needed.
     // For now, standard Manhattan works reasonably well for vertical stacks unless extremely close.
     
     const midY = sy + (deltaY / 2);
     const safeChamfer = Math.min(chamferSize, Math.abs(deltaX) / 2, Math.abs(deltaY) / 2);

     if (Math.abs(deltaX) < 5) {
        path = `M ${sx} ${sy} L ${tx} ${ty}`;
     } else {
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
  // -------------------------------------------------------------------------
  // SCENARIO 3: Mixed (Horizontal to Vertical)
  // Common in Mind Maps (Left/Right to Top/Bottom)
  // -------------------------------------------------------------------------
  else {
    // Just simple L-shape for mixed connections
    path = `M ${sx} ${sy} L ${tx} ${sy} L ${tx} ${ty}`;
    
    // Ideally we apply chamfers here too, but for "through node" fixes, 
    // the simple L-shape usually avoids the source body immediately.
  }

  return [path, center];
};