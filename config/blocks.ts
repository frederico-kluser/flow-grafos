import { Play, Zap, Split, Webhook, Box, Database, Brain } from 'lucide-react';
import { BlockBuilder } from '../utils/BlockBuilder';
import { BlockDefinition } from '../types';

/**
 * --- BLOCK REGISTRY ---
 * Define all available block types here using the BlockBuilder.
 * This serves as the single source of truth for block styles and behavior.
 * 
 * Colors based on design guide:
 * Trigger: #FF6D5A (Coral)
 * Action: #0DA5B8 (Cyan)
 * Logic: #9B59B6 (Purple)
 * Transform/AI: #E91E63 (Pink)
 * Data: #27AE60 (Green)
 */

const triggerBlock = new BlockBuilder('trigger', 'Start Trigger')
  .setGroup('Triggers', '#FF6D5A', Play)
  .setInputs(0)
  .setOutputs(1)
  .build();

const actionBlock = new BlockBuilder('action', 'Send Email')
  .setGroup('Actions', '#0DA5B8', Zap)
  .setInputs(1)
  .setOutputs(1)
  .build();

const conditionBlock = new BlockBuilder('condition', 'If / Else')
  .setGroup('Logic', '#9B59B6', Split)
  .setInputs(1)
  .setOutputs(2)
  .build();

const webhookBlock = new BlockBuilder('webhook', 'Webhook')
  .setGroup('Integrations', '#8E44AD', Webhook)
  .setInputs(0)
  .setOutputs(1)
  .build();

const aiBlock = new BlockBuilder('ai', 'AI Generate')
  .setGroup('Intelligence', '#E91E63', Brain)
  .setInputs(1)
  .setOutputs(1)
  .build();

const dbBlock = new BlockBuilder('database', 'Save to DB')
  .setGroup('Data', '#27AE60', Database)
  .setInputs(1)
  .setOutputs(1)
  .build();

// Export as a map for O(1) lookups
export const BLOCK_REGISTRY: Record<string, BlockDefinition> = {
  [triggerBlock.type]: triggerBlock,
  [actionBlock.type]: actionBlock,
  [conditionBlock.type]: conditionBlock,
  [webhookBlock.type]: webhookBlock,
  [aiBlock.type]: aiBlock,
  [dbBlock.type]: dbBlock,
};

// Export as an array for iteration (menus, etc)
export const AVAILABLE_BLOCKS = Object.values(BLOCK_REGISTRY);

/**
 * Helper to generate dynamic styles based on the hex color.
 * Uses inline styles for colors that can't be mapped to Tailwind classes easily.
 * 
 * @param {string} colorHex - The theme color in Hex format.
 * @returns {Object} Style objects for React.
 */
export const getThemeStyles = (colorHex: string) => {
  return {
    // Header background with slight transparency for dark mode feel
    headerStyle: {
      backgroundColor: colorHex,
      color: '#ffffff',
    },
    // Icon background (usually slightly darker or lighter)
    iconStyle: {
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
      color: '#ffffff',
    },
    // Border color matching the theme
    borderStyle: {
      borderColor: colorHex,
    },
    // Badge background
    badgeStyle: {
      backgroundColor: colorHex,
    }
  };
};