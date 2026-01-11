import React, { memo } from 'react';
import { NodeType } from '../../types';
import { BLOCK_REGISTRY, getThemeStyles } from '../../config/blocks';
import { HelpCircle } from 'lucide-react';

interface NodeHeaderProps {
  label: string;
  type: NodeType;
}

/**
 * The header section of a node containing icon, label and type.
 * Uses the Block Registry to determine styles dynamically.
 *
 * @param {NodeHeaderProps} props - The component props.
 * @returns {JSX.Element} The rendered header.
 */
export const NodeHeader = memo(({ label, type }: NodeHeaderProps) => {
  // Lookup definition
  const definition = BLOCK_REGISTRY[type];
  
  // Fallback if type not found (e.g. if we remove a definition but data remains)
  const themeColor = definition?.theme.color || '#64748B';
  const Icon = definition?.theme.icon || HelpCircle;
  const typeLabel = definition?.theme.name || 'Unknown';
  
  const styles = getThemeStyles(themeColor);

  return (
    <div className="p-3 rounded-t-lg flex items-center gap-3 border-b border-gray-100 dark:border-gray-700" style={styles.headerStyle}>
      <div className="p-2 rounded-lg backdrop-blur-sm" style={styles.iconStyle}>
        <Icon size={18} />
      </div>
      <div className="flex-1">
        <h3 className="text-sm font-bold text-white leading-tight">{label}</h3>
        <p className="text-xs text-white/80 capitalize">{typeLabel}</p>
      </div>
    </div>
  );
});

NodeHeader.displayName = 'NodeHeader';