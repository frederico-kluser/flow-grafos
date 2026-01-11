import { LucideIcon } from 'lucide-react';
import { BlockDefinition, BlockTheme, ConnectorConfig, NodeType, EditorMode } from '../types';

/**
 * A Fluent Builder class for constructing Block Definitions.
 * This ensures all blocks in the application follow a consistent schema
 * for styles, behavior, and connectivity.
 */
export class BlockBuilder {
  private type: NodeType;
  private label: string;
  private theme: BlockTheme;
  private connectors: ConnectorConfig;
  private mode: EditorMode | 'both';

  /**
   * Initializes a new BlockBuilder.
   * @param {string} type - The unique internal identifier for this block type (e.g., 'trigger').
   * @param {string} defaultLabel - The default display name for new instances of this block.
   */
  constructor(type: string, defaultLabel: string) {
    this.type = type;
    this.label = defaultLabel;
    this.mode = 'flow'; // Default to flow
    // Default configuration
    this.theme = {
      name: 'General',
      color: 'gray',
      icon: null as any, // Must be set via setGroup
    };
    this.connectors = {
      left: 1,
      right: 1,
      top: 0,
      bottom: 0
    };
  }

  /**
   * Defines the visual grouping and icon for the block.
   * 
   * @param {string} groupName - The name of the group (e.g., "Logic", "Integrations").
   * @param {BlockTheme['color']} color - The color theme ('emerald', 'blue', 'amber', 'purple', etc.).
   * @param {LucideIcon} icon - The Lucide React icon component to display in the header.
   * @returns {BlockBuilder} The builder instance for chaining.
   */
  setGroup(groupName: string, color: BlockTheme['color'], icon: LucideIcon): this {
    this.theme = {
      name: groupName,
      color: color,
      icon: icon,
    };
    return this;
  }

  setMode(mode: EditorMode | 'both'): this {
    this.mode = mode;
    return this;
  }

  /**
   * Configures the input (Left) handles for the block.
   */
  setInputs(count: number): this {
    this.connectors.left = Math.max(0, count);
    return this;
  }

  /**
   * Configures the output (Right) handles for the block.
   */
  setOutputs(count: number): this {
    this.connectors.right = Math.max(0, count);
    return this;
  }

  /**
   * Configures handles for all sides (Mind Map style)
   */
  setOmniDirectional(hasHandles: boolean): this {
    const count = hasHandles ? 1 : 0;
    this.connectors = { top: count, bottom: count, left: count, right: count };
    return this;
  }

  /**
   * Finalizes the configuration and returns the BlockDefinition.
   * 
   * @returns {BlockDefinition} The complete block definition object.
   */
  build(): BlockDefinition {
    if (!this.theme.icon) {
      throw new Error(`Block ${this.type} must have an icon defined via setGroup()`);
    }

    return {
      type: this.type,
      label: this.label,
      theme: this.theme,
      connectors: this.connectors,
      mode: this.mode
    };
  }
}