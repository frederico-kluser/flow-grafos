import { LucideIcon } from 'lucide-react';
import { BlockDefinition, BlockTheme, ConnectorConfig, NodeType } from '../types';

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

  /**
   * Initializes a new BlockBuilder.
   * @param {string} type - The unique internal identifier for this block type (e.g., 'trigger').
   * @param {string} defaultLabel - The default display name for new instances of this block.
   */
  constructor(type: string, defaultLabel: string) {
    this.type = type;
    this.label = defaultLabel;
    // Default configuration
    this.theme = {
      name: 'General',
      color: 'gray',
      icon: null as any, // Must be set via setGroup
    };
    this.connectors = {
      inputs: 1,
      outputs: 1,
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

  /**
   * Configures the input handles for the block.
   * 
   * @param {number} count - Number of input connection points (default 1).
   * @returns {BlockBuilder} The builder instance for chaining.
   */
  setInputs(count: number): this {
    this.connectors.inputs = Math.max(0, count);
    return this;
  }

  /**
   * Configures the output handles for the block.
   * 
   * @param {number} count - Number of output connection points (default 1).
   * @returns {BlockBuilder} The builder instance for chaining.
   */
  setOutputs(count: number): this {
    this.connectors.outputs = Math.max(0, count);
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
    };
  }
}