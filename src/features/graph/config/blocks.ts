import { Play, Zap, Split, Webhook, Database, Brain, CircleDot, LucideIcon } from 'lucide-react';
import { BlockDefinition, BlockTheme, ConnectorConfig, EditorMode } from '../types';

interface BlockConfigInput {
  type: string;
  label: string;
  group: string;
  color: string;
  icon: LucideIcon;
  mode?: EditorMode | 'both';
  inputs?: number;
  outputs?: number;
  isOmniDirectional?: boolean;
}

/**
 * Factory Function pura para criar definições de bloco.
 * Garante consistência de tipos e valores default.
 */
const createBlockDefinition = (config: BlockConfigInput): BlockDefinition => {
  const {
    type,
    label,
    group,
    color,
    icon,
    mode = 'flow',
    inputs = 0,
    outputs = 0,
    isOmniDirectional = false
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

// --- DEFINIÇÕES DE BLOCOS ---

const triggerBlock = createBlockDefinition({
  type: 'trigger',
  label: 'Start Trigger',
  group: 'Triggers',
  color: '#FF6D5A',
  icon: Play,
  mode: 'flow',
  inputs: 0,
  outputs: 1
});

const actionBlock = createBlockDefinition({
  type: 'action',
  label: 'Send Email',
  group: 'Actions',
  color: '#0DA5B8',
  icon: Zap,
  mode: 'flow',
  inputs: 1,
  outputs: 1
});

const conditionBlock = createBlockDefinition({
  type: 'condition',
  label: 'If / Else',
  group: 'Logic',
  color: '#9B59B6',
  icon: Split,
  mode: 'flow',
  inputs: 1,
  outputs: 2
});

const webhookBlock = createBlockDefinition({
  type: 'webhook',
  label: 'Webhook',
  group: 'Integrations',
  color: '#8E44AD',
  icon: Webhook,
  mode: 'flow',
  inputs: 0,
  outputs: 1
});

const aiBlock = createBlockDefinition({
  type: 'ai',
  label: 'AI Generate',
  group: 'Intelligence',
  color: '#E91E63',
  icon: Brain,
  mode: 'flow',
  inputs: 1,
  outputs: 1
});

const dbBlock = createBlockDefinition({
  type: 'database',
  label: 'Save to DB',
  group: 'Data',
  color: '#27AE60',
  icon: Database,
  mode: 'flow',
  inputs: 1,
  outputs: 1
});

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
  [triggerBlock.type]: triggerBlock,
  [actionBlock.type]: actionBlock,
  [conditionBlock.type]: conditionBlock,
  [webhookBlock.type]: webhookBlock,
  [aiBlock.type]: aiBlock,
  [dbBlock.type]: dbBlock,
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
