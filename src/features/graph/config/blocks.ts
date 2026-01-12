import { CircleDot, LucideIcon } from 'lucide-react';
import { BlockDefinition, BlockTheme, ConnectorConfig, EditorMode } from '../types';

interface BlockConfigInput {
  type: string;
  label: string;
  group: string;
  color: string;
  icon: LucideIcon;
  mode?: EditorMode;
  inputs?: number;
  outputs?: number;
  isOmniDirectional?: boolean;
}

/**
 * Factory Function pura para criar definições de bloco.
 */
const createBlockDefinition = (config: BlockConfigInput): BlockDefinition => {
  const {
    type,
    label,
    group,
    color,
    icon,
    mode = 'mindmap',
    inputs = 0,
    outputs = 0,
    isOmniDirectional = true
  } = config;

  const theme: BlockTheme = { name: group, color, icon };

  let connectors: ConnectorConfig;
  if (isOmniDirectional) {
    connectors = { top: 1, bottom: 1, left: 1, right: 1 };
  } else {
    connectors = {
      left: Math.max(0, inputs),
      right: Math.max(0, outputs),
      top: 0,
      bottom: 0
    };
  }

  return { type, label, theme, connectors, mode };
};

// --- MIND MAP BLOCK ---

const mindMapBlock = createBlockDefinition({
  type: 'mindmap_node',
  label: 'Topic',
  group: 'Mind Map',
  color: '#6366f1',
  icon: CircleDot,
  mode: 'mindmap',
  isOmniDirectional: true
});

// Registry O(1) Lookup
export const BLOCK_REGISTRY: Record<string, BlockDefinition> = {
  [mindMapBlock.type]: mindMapBlock,
};

// Array para iteração
export const AVAILABLE_BLOCKS = Object.values(BLOCK_REGISTRY);

export const getThemeStyles = (colorHex: string) => ({
  headerStyle: { backgroundColor: colorHex, color: '#ffffff' },
  iconStyle: { backgroundColor: 'rgba(255, 255, 255, 0.2)', color: '#ffffff' },
  borderStyle: { borderColor: colorHex },
  badgeStyle: { backgroundColor: colorHex }
});