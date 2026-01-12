import { useEffect, useRef } from 'react';

/**
 * Hook to automatically measure the DOM element size and update the node data.
 * Optimized to avoid observer re-creation and redundant updates.
 * 
 * @param id - The node ID.
 * @param updateNodeData - Function to update the global state.
 */
export const useNodeResize = (
  id: string, 
  updateNodeData: (id: string, data: { width?: number; height?: number }) => void
) => {
  const nodeRef = useRef<HTMLDivElement>(null);
  
  // Use a ref for the callback to keep the effect dependency stable
  const updateRef = useRef(updateNodeData);
  
  // Store last size to prevent redundant updates and loops
  const sizeRef = useRef<{width: number, height: number} | null>(null);

  useEffect(() => {
    updateRef.current = updateNodeData;
  }, [updateNodeData]);

  useEffect(() => {
    const element = nodeRef.current;
    if (!element) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        let width, height;

        if (entry.borderBoxSize && entry.borderBoxSize.length > 0) {
           // Modern browsers
           width = entry.borderBoxSize[0].inlineSize;
           height = entry.borderBoxSize[0].blockSize;
        } else {
           // Fallback
           width = entry.contentRect.width;
           height = entry.contentRect.height;
        }
        
        const newW = Math.round(width);
        const newH = Math.round(height);

        // Only update if changed significantly to prevent history spam and render loops
        if (!sizeRef.current || sizeRef.current.width !== newW || sizeRef.current.height !== newH) {
            sizeRef.current = { width: newW, height: newH };
            // Call via ref to avoid effect dependency causing re-observation
            updateRef.current(id, { width: newW, height: newH });
        }
      }
    });

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, [id]); // Dependency list is now stable (only ID)

  return nodeRef;
};