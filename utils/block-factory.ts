import { LucideIcon } from 'lucide-react';
import { BlockDefinition, BlockTheme, ConnectorConfig, NodeType, EditorMode } from '../types';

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
 * Cria uma definição de bloco de forma funcional, garantindo tipagem estrita e imutabilidade.
 * Substitui o antigo padrão OOP BlockBuilder.
 * 
 * @param config Configuração do bloco
 * @returns BlockDefinition validado
 */
export const createBlockDefinition = (config: BlockConfigInput): BlockDefinition => {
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

  // Definição de Tema
  const theme: BlockTheme = {
    name: group,
    color: color,
    icon: icon
  };

  // Configuração de Conectores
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

  return {
    type,
    label,
    theme,
    connectors,
    mode
  };
};