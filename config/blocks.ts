import { Play, Zap, Split, Webhook, Database, Brain, CircleDot } from 'lucide-react';
import { BlockBuilder } from '../utils/BlockBuilder';
import { BlockDefinition } from '../types';

/**
 * --- BLOCK REGISTRY ---
 * Define all available block types here using the BlockBuilder.
 */

// --- FLOW MODE BLOCKS ---

const triggerBlock = new BlockBuilder('trigger', 'Start Trigger')
  .setGroup('Triggers', '#FF6D5A', Play)
  .setInputs(0)
  .setOutputs(1)
  .setMode('flow')
  .build();

const actionBlock = new BlockBuilder('action', 'Send Email')
  .setGroup('Actions', '#0DA5B8', Zap)
  .setInputs(1)
  .setOutputs(1)
  .setMode('flow')
  .build();

const conditionBlock = new BlockBuilder('condition', 'If / Else')
  .setGroup('Logic', '#9B59B6', Split)
  .setInputs(1)
  .setOutputs(2)
  .setMode('flow')
  .build();

const webhookBlock = new BlockBuilder('webhook', 'Webhook')
  .setGroup('Integrations', '#8E44AD', Webhook)
  .setInputs(0)
  .setOutputs(1)
  .setMode('flow')
  .build();

const aiBlock = new BlockBuilder('ai', 'AI Generate')
  .setGroup('Intelligence', '#E91E63', Brain)
  .setInputs(1)
  .setOutputs(1)
  .setMode('flow')
  .build();

const dbBlock = new BlockBuilder('database', 'Save to DB')
  .setGroup('Data', '#27AE60', Database)
  .setInputs(1)
  .setOutputs(1)
  .setMode('flow')
  .build();

// --- MIND MAP MODE BLOCK ---

const mindMapBlock = new BlockBuilder('mindmap_node', 'Topic')
  .setGroup('Mind Map', '#6366f1', CircleDot) // Indigo color
  .setOmniDirectional(true) // Enable Top, Bottom, Left, Right
  .setMode('mindmap')
  .build();

// Export as a map for O(1) lookups
export const BLOCK_REGISTRY: Record<string, BlockDefinition> = {
  [triggerBlock.type]: triggerBlock,
  [actionBlock.type]: actionBlock,
  [conditionBlock.type]: conditionBlock,
  [webhookBlock.type]: webhookBlock,
  [aiBlock.type]: aiBlock,
  [dbBlock.type]: dbBlock,
  [mindMapBlock.type]: mindMapBlock,
};

// Export as an array for iteration (menus, etc)
export const AVAILABLE_BLOCKS = Object.values(BLOCK_REGISTRY);

/**
 * Helper to generate dynamic styles based on the hex color.
 */
export const getThemeStyles = (colorHex: string) => {
  return {
    headerStyle: { backgroundColor: colorHex, color: '#ffffff' },
    iconStyle: { backgroundColor: 'rgba(255, 255, 255, 0.2)', color: '#ffffff' },
    borderStyle: { borderColor: colorHex },
    badgeStyle: { backgroundColor: colorHex }
  };
};