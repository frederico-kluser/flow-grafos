import { LucideIcon } from 'lucide-react';

/**
 * Represents a 2D coordinate in the Cartesian plane.
 * Used for node positions, mouse coordinates, and bezier curve points.
 */
export interface Position {
  x: number;
  y: number;
}

export type EditorMode = 'flow' | 'mindmap';

/**
 * Node types are dynamic strings defined in the registry.
 * Examples: 'trigger', 'action', 'condition'.
 */
export type NodeType = string;

/**
 * Represents the execution status of a node during simulation.
 * - `idle`: Default state.
 * - `running`: Currently active/processing.
 * - `success`: Successfully executed.
 * - `error`: Failed execution.
 */
export type NodeStatus = 'idle' | 'running' | 'success' | 'error';

/**
 * Defines the visual theme of a block group (e.g., Logic, Integrations).
 */
export interface BlockTheme {
  /** The display name of the group */
  name: string;
  /** The primary color (Hex or Tailwind class) */
  color: string;
  /** The Lucide icon component */
  icon: LucideIcon;
}

/**
 * Configuration for a block's handles on all 4 sides.
 * For Flow mode, we typically use left (inputs) and right (outputs).
 * For Mind Map mode, we use all 4.
 */
export interface ConnectorConfig {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/**
 * The static definition of a block type created by the `BlockBuilder`.
 * Serves as a blueprint for creating new Node instances.
 */
export interface BlockDefinition {
  type: NodeType;
  label: string;
  theme: BlockTheme;
  connectors: ConnectorConfig;
  mode: EditorMode | 'both'; // Which mode is this block available in?
}

/**
 * Data structure representing a single node instance in the graph.
 * This is the state stored in memory and saved to JSON.
 */
export interface NodeData {
  /** Unique UUID */
  id: string;
  /** The type key matching a BlockDefinition */
  type: NodeType;
  /** User-editable label */
  label: string;
  /** X/Y coordinates on the canvas */
  position: Position;
  /** Width in pixels (fixed) */
  width: number;
  /** Height in pixels (dynamic based on content) */
  height: number;
  
  // --- Handles count override ---
  inputs: number;  // Deprecated conceptually, maps to 'left' in flow
  outputs: number; // Deprecated conceptually, maps to 'right' in flow
  
  // New handle specific counts (optional overrides)
  handles?: Partial<ConnectorConfig>;

  /** arbitrary data storage for node logic */
  data?: Record<string, any>;
  
  // --- Visual/Runtime State (Not always persisted) ---
  
  /** Current execution status */
  status?: NodeStatus;
  /** Time taken to execute (for display) */
  executionTime?: string;
  /** Visual badges overlaid on the node */
  badges?: {
    count?: number;
    warning?: boolean;
    error?: boolean;
    errorMessage?: string; 
  };
}

/**
 * Data structure representing a connection between two nodes.
 */
export interface EdgeData {
  id: string;
  source: string; // Node ID
  sourceHandle: number; // Index of the handle
  sourceHandleSide?: 'top'|'bottom'|'left'|'right'; // New: Side tracking
  target: string; // Node ID
  targetHandle: number; // Index of the handle
  targetHandleSide?: 'top'|'bottom'|'left'|'right'; // New: Side tracking
}

/**
 * Represents the viewport state (camera).
 */
export interface ViewportTransform {
  x: number;
  y: number;
  zoom: number;
}

export type HandleType = 'source' | 'target' | 'universal';

/**
 * Represents a temporary connection being drawn by the user.
 * Supports bidirectional linking (drawing from Input to Output or vice-versa).
 */
export interface ConnectionDraft {
  /** The ID of the node where the drag started */
  sourceNodeId: string;
  /** The index of the handle where the drag started */
  sourceHandleIndex: number;
  /** The side where the drag started */
  sourceSide: 'top'|'bottom'|'left'|'right';
  /** The current mouse position in world coordinates */
  currentPosition: Position;
  /** 
   * Indicates if the user started dragging from a 'source' (Output) 
   * or a 'target' (Input) handle.
   */
  startType: HandleType; 
}

/**
 * --- SYSTEM MEMORY STRUCTURE ---
 * This interface controls the entire serialized state of the application.
 * It is the schema used for Import/Export JSON files.
 */
export interface FlowProject {
  version: string;
  metadata: {
    name: string;
    createdAt: number;
    lastModified: number;
  };
  mode: EditorMode; // REQUIRED: Identifies the pattern (flow vs mindmap)
  viewport: ViewportTransform;
  nodes: NodeData[];
  edges: EdgeData[];
}