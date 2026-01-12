import { useEffect, useRef } from 'react';

export const useNodeResize = (
  id: string, 
  updateNodeData: (id: string, data: { width?: number; height?: number }) => void
) => {
  const nodeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = nodeRef.current;
    if (!element) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        let width, height;
        if (entry.borderBoxSize && entry.borderBoxSize.length > 0) {
           width = entry.borderBoxSize[0].inlineSize;
           height = entry.borderBoxSize[0].blockSize;
        } else {
           width = entry.contentRect.width;
           height = entry.contentRect.height;
        }
        
        updateNodeData(id, { 
          width: Math.round(width), 
          height: Math.round(height) 
        });
      }
    });

    observer.observe(element);
    return () => observer.disconnect();
  }, [id, updateNodeData]);

  return nodeRef;
};