import React, { memo } from 'react';
import { NodeType } from '../../features/graph/types';
import { BLOCK_REGISTRY, getThemeStyles } from '../../features/graph/config/blocks';
import { HelpCircle } from 'lucide-react';
import { getContrastColor } from '../../shared/utils/color';

interface NodeHeaderProps {
  label: string;
  type: NodeType;
  customColor?: string;
  parentShapeClass?: string;
}

export const NodeHeader = memo(({ label, type, customColor, parentShapeClass }: NodeHeaderProps) => {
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

  // Heuristic: If the parent shape is "rounded-none", the header should be too. 
  // If it's "rounded-xl", header top should be "rounded-t-xl".
  // To keep it simple visually, we apply a consistent top-radius, 
  // BUT we enforce "rounded-t-[inherit]" to match the parent's top curvature if we apply the class here.
  
  // Actually, standard CSS behavior: if parent has rounded corners and overflow-hidden, child is clipped.
  // But we use visible overflow for handles. 
  // So we mirror the top-part of the parent shape class here manually or via string manipulation.
  
  // Simple mapping for common top shapes:
  let headerRadius = 'rounded-t-xl'; // Default
  if (parentShapeClass?.includes('rounded-none')) headerRadius = 'rounded-none';
  if (parentShapeClass?.includes('rounded-[2rem]')) headerRadius = 'rounded-t-[2rem]';
  if (parentShapeClass?.includes('rounded-full')) headerRadius = 'rounded-t-3xl'; // Approximation for pill
  if (parentShapeClass?.includes('rounded-tr-[3rem]')) headerRadius = 'rounded-tr-[3rem] rounded-tl-lg';
  if (parentShapeClass?.includes('rounded-tl-[3rem]')) headerRadius = 'rounded-tl-[3rem] rounded-tr-lg';
  if (parentShapeClass?.includes('rounded-tl-2xl') && parentShapeClass?.includes('rounded-tr-none')) headerRadius = 'rounded-tl-2xl rounded-tr-none';
  if (parentShapeClass?.includes('rounded-t-2xl')) headerRadius = 'rounded-t-2xl';

  return (
    <div 
      className={`p-3 flex items-center gap-3 border-b border-gray-100 dark:border-gray-700 transition-colors duration-300 ${headerRadius}`} 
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