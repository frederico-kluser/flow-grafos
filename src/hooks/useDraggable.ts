import React, { useState, useCallback, useRef } from 'react';

interface Position {
  x: number;
  y: number;
}

export const useDraggable = (initialPos: Position = { x: 0, y: 0 }) => {
  const [position, setPosition] = useState(initialPos);
  const isDragging = useRef(false);
  const dragStartPos = useRef({ x: 0, y: 0 });
  const elementStartPos = useRef({ x: 0, y: 0 });

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    // Only allow left click
    if (e.button !== 0) return;
    
    // Prevent default to stop text selection, etc. unless on input
    // This makes dragging smoother
    if (!(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
    }
    
    e.stopPropagation();

    isDragging.current = true;
    dragStartPos.current = { x: e.clientX, y: e.clientY };
    elementStartPos.current = { ...position };

    const handleMouseMove = (event: MouseEvent) => {
      if (!isDragging.current) return;
      
      const dx = event.clientX - dragStartPos.current.x;
      const dy = event.clientY - dragStartPos.current.y;
      
      setPosition({
        x: elementStartPos.current.x + dx,
        y: elementStartPos.current.y + dy
      });
    };

    const handleMouseUp = () => {
      isDragging.current = false;
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  }, [position]);

  return { position, handleMouseDown };
};