import { useEffect, useRef } from 'react';

/**
 * Hook to automatically measure the DOM element size and update the node data.
 * This ensures that if the content grows (e.g. text wrap), the graph lines adjust.
 * 
 * @param id - The node ID.
 * @param updateNodeData - Function to update the global state.
 */
export const useNodeResize = (
  id: string, 
  updateNodeData: (id: string, data: { width?: number; height?: number }) => void
) => {
  const nodeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = nodeRef.current;
    if (!element) return;

    // ResizeObserver is efficient and only fires when dimensions actually change
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        let width, height;

        if (entry.borderBoxSize && entry.borderBoxSize.length > 0) {
           // Modern browsers support borderBoxSize which includes padding and border.
           // This returns the unscaled CSS pixel size of the element, which is correct for our logic.
           width = entry.borderBoxSize[0].inlineSize;
           height = entry.borderBoxSize[0].blockSize;
        } else {
           // Fallback for older browsers
           width = entry.contentRect.width;
           height = entry.contentRect.height;
           // If box-sizing is border-box (which it is via Tailwind), contentRect might be slightly smaller
           // than border-box, but for handle positioning it is usually acceptable fallback.
           // Ideally we would add computed borders, but this path is rarely taken in modern browsers.
        }
        
        // CRITICAL FIX: We do NOT use getBoundingClientRect() here anymore.
        // getBoundingClientRect() returns value affected by CSS transforms (like the graph Zoom).
        // If we used it, zooming in would make the node 'larger' in data, pushing handles way down/out.
        
        updateNodeData(id, { 
          width: Math.round(width), 
          height: Math.round(height) 
        });
      }
    });

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, [id, updateNodeData]);

  return nodeRef;
};