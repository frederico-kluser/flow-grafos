import { Play, Zap, Split, Webhook, Database, Brain, CircleDot } from 'lucide-react';
import { createBlockDefinition } from '../utils/block-factory';
import { BlockDefinition } from '../types';

/**
 * --- BLOCK REGISTRY ---
 * Definição declarativa e funcional de todos os blocos disponíveis.
 */

// --- FLOW MODE BLOCKS ---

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

// --- MIND MAP MODE BLOCK ---

const mindMapBlock = createBlockDefinition({
  type: 'mindmap_node',
  label: 'Topic',
  group: 'Mind Map',
  color: '#6366f1',
  icon: CircleDot,
  mode: 'mindmap',
  isOmniDirectional: true
});

// Exportação otimizada para lookup O(1)
export const BLOCK_REGISTRY: Record<string, BlockDefinition> = {
  [triggerBlock.type]: triggerBlock,
  [actionBlock.type]: actionBlock,
  [conditionBlock.type]: conditionBlock,
  [webhookBlock.type]: webhookBlock,
  [aiBlock.type]: aiBlock,
  [dbBlock.type]: dbBlock,
  [mindMapBlock.type]: mindMapBlock,
};

// Exportação para iteração (menus)
export const AVAILABLE_BLOCKS = Object.values(BLOCK_REGISTRY);

/**
 * Helper puro para gerar estilos dinâmicos baseados em hex.
 * Mantido como função pura para fácil teste e memoização se necessário.
 */
export const getThemeStyles = (colorHex: string) => {
  return {
    headerStyle: { backgroundColor: colorHex, color: '#ffffff' },
    iconStyle: { backgroundColor: 'rgba(255, 255, 255, 0.2)', color: '#ffffff' },
    borderStyle: { borderColor: colorHex },
    badgeStyle: { backgroundColor: colorHex }
  };
};