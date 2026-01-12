import { LucideIcon } from 'lucide-react';
import { Position, ViewportTransform } from '../../shared/types/common';

export type { Position, ViewportTransform };

export type EditorMode = 'flow' | 'mindmap';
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
  mode: EditorMode | 'both';
}

export interface NodeData {
  id: string;
  type: NodeType;
  label: string;
  position: Position;
  width: number;
  height: number;
  inputs: number;  // Legacy: maps to left
  outputs: number; // Legacy: maps to right
  handles?: Partial<ConnectorConfig>;
  data?: Record<string, unknown>;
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
  color?: string; // New: Custom trace color
}

export interface ConnectionDraft {
  sourceNodeId: string;
  sourceHandleIndex: number;
  sourceSide: HandleSide;
  currentPosition: Position;
  startType: HandleType; 
}

export interface FlowProject {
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
}