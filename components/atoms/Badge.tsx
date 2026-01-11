import React from 'react';

interface BadgeProps {
  count?: number;
  type?: 'default' | 'error' | 'warning' | 'success';
  title?: string;
}

/**
 * A small circular or pill-shaped badge to display counts or status alerts.
 *
 * @param {BadgeProps} props - The component props.
 * @returns {JSX.Element | null} The rendered badge.
 */
export const Badge: React.FC<BadgeProps> = ({ count, type = 'default', title }) => {
  if (count === undefined || count === 0) return null;

  let bgClass = 'bg-indigo-500';
  if (type === 'error') bgClass = 'bg-red-500 animate-pulse';
  if (type === 'warning') bgClass = 'bg-amber-500';
  if (type === 'success') bgClass = 'bg-green-500';

  return (
    <div 
      className={`absolute -top-2 -right-2 min-w-[20px] h-5 px-1.5 rounded-full ${bgClass} text-white text-[10px] font-bold flex items-center justify-center shadow-sm z-50 transition-transform hover:scale-110 cursor-help`}
      title={title}
    >
      {count > 99 ? '99+' : count}
    </div>
  );
};