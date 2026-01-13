
import { LucideIcon } from 'lucide-react';
import { Position, ViewportTransform } from '../../shared/types/common';

export type { Position, ViewportTransform };

export type EditorMode = 'mindmap';
export type NodeType = string;
export type NodeStatus = 'idle' | 'running' | 'success' | 'error';
export type HandleType = 'source' | 'target' | 'universal';
export type HandleSide = 'top' | 'bottom' | 'left' | 'right';

export interface ConnectorConfig {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface BlockTheme {
  name: string;
  color: string;
  icon: LucideIcon;
}

export interface BlockDefinition {
  type: NodeType;
  label: string;
  theme: BlockTheme;
  connectors: ConnectorConfig;
  mode: EditorMode;
}

export interface ChecklistItem {
  id: string;
  text: string;
  completed: boolean;
}

export interface NodeData {
  id: string;
  type: NodeType;
  label: string;
  position: Position;
  width: number;
  height: number;
  // Legacy flow props kept for compatibility but unused
  inputs: number;
  outputs: number;
  handles?: Partial<ConnectorConfig>;
  // Custom user-defined color overrides the block theme
  color?: string; 
  data?: {
    description?: string;
    imageUrl?: string;
    shape?: string;
    checklist?: ChecklistItem[];
    [key: string]: any;
  };
  status?: NodeStatus;
  executionTime?: string;
  badges?: {
    count?: number;
    warning?: boolean;
    error?: boolean;
    errorMessage?: string; 
  };
}

export interface EdgeData {
  id: string;
  source: string;
  sourceHandle: number;
  sourceHandleSide?: HandleSide;
  target: string;
  targetHandle: number;
  targetHandleSide?: HandleSide;
  color?: string;
  collapsed?: boolean; // New: Controls visibility of the target subtree
}

export interface ConnectionDraft {
  sourceNodeId: string;
  sourceHandleIndex: number;
  sourceSide: HandleSide;
  currentPosition: Position;
  startType: HandleType; 
}

export interface SelectionBox {
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
}

export interface FlowProject {
  id: string; // Unique Project ID for IndexedDB keys
  version: string;
  metadata: {
    name: string;
    createdAt: number;
    lastModified: number;
  };
  mode: EditorMode;
  viewport: ViewportTransform;
  nodes: NodeData[];
  edges: EdgeData[];
  config?: {
    backgroundColor?: string | null;
  };
}
