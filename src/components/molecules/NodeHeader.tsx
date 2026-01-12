import React, { memo } from 'react';
import { NodeType } from '../../features/graph/types';
import { BLOCK_REGISTRY, getThemeStyles } from '../../features/graph/config/blocks';
import { HelpCircle } from 'lucide-react';
import { getContrastColor } from '../../shared/utils/color';

interface NodeHeaderProps {
  label: string;
  type: NodeType;
  customColor?: string;
}

export const NodeHeader = memo(({ label, type, customColor }: NodeHeaderProps) => {
  const definition = BLOCK_REGISTRY[type];
  
  // Use custom color if provided, otherwise fallback to definition theme
  const themeColor = customColor || definition?.theme.color || '#64748B';
  const Icon = definition?.theme.icon || HelpCircle;
  const typeLabel = definition?.theme.name || 'Unknown';
  
  const styles = getThemeStyles(themeColor);
  
  // Calculate text contrast if using custom color
  const textColor = customColor ? getContrastColor(customColor) : '#ffffff';
  const iconBg = customColor 
    ? (textColor === 'black' ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.2)') 
    : 'rgba(255, 255, 255, 0.2)';

  return (
    <div 
      className="p-3 rounded-t-lg flex items-center gap-3 border-b border-gray-100 dark:border-gray-700 transition-colors duration-300" 
      style={{ backgroundColor: themeColor, color: textColor }}
    >
      <div 
        className="p-2 rounded-lg backdrop-blur-sm transition-colors duration-300" 
        style={{ backgroundColor: iconBg, color: textColor }}
      >
        <Icon size={18} />
      </div>
      <div className="flex-1">
        <h3 className="text-sm font-bold leading-tight" style={{ color: textColor }}>{label}</h3>
        <p className="text-xs capitalize opacity-80" style={{ color: textColor }}>{typeLabel}</p>
      </div>
    </div>
  );
});

NodeHeader.displayName = 'NodeHeader';