import React from 'react';
import { NodeStatus as StatusType } from '../../types';
import { Loader2, CheckCircle2, XCircle, Clock } from 'lucide-react';

interface NodeStatusProps {
  status?: StatusType;
  time?: string;
}

/**
 * Renders the status footer for a node.
 *
 * @param {NodeStatusProps} props - Component props.
 * @returns {JSX.Element | null} The status indicator.
 */
export const NodeStatus: React.FC<NodeStatusProps> = ({ status = 'idle', time }) => {
  if (status === 'idle') return null;

  const getStatusConfig = () => {
    switch (status) {
      case 'running':
        return { color: 'text-amber-500', icon: Loader2, text: 'Running...', animate: 'animate-spin' };
      case 'success':
        return { color: 'text-green-500', icon: CheckCircle2, text: time ? `Completed in ${time}` : 'Success', animate: '' };
      case 'error':
        return { color: 'text-red-500', icon: XCircle, text: 'Failed', animate: '' };
      default:
        return { color: 'text-gray-400', icon: Clock, text: 'Idle', animate: '' };
    }
  };

  const config = getStatusConfig();
  const Icon = config.icon;

  return (
    <div className="px-3 py-2 border-t border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 rounded-b-xl flex items-center gap-2">
      <Icon size={12} className={`${config.color} ${config.animate}`} />
      <span className={`text-[10px] font-medium ${config.color}`}>
        {config.text}
      </span>
    </div>
  );
};