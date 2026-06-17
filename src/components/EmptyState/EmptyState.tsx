import React from 'react';
import { Inbox, Search, FileX, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
    icon?: React.ReactNode;
  };
  variant?: 'default' | 'search' | 'error' | 'empty';
  className?: string;
}

const variantConfig = {
  default: {
    icon: <Inbox className="w-16 h-16 text-gray-300" />,
    iconBg: 'bg-gray-50',
  },
  search: {
    icon: <Search className="w-16 h-16 text-gray-300" />,
    iconBg: 'bg-gray-50',
  },
  error: {
    icon: <FileX className="w-16 h-16 text-danger-400" />,
    iconBg: 'bg-danger-50',
  },
  empty: {
    icon: <Inbox className="w-16 h-16 text-gray-300" />,
    iconBg: 'bg-gray-50',
  },
};

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  variant = 'default',
  className,
}) => {
  const config = variantConfig[variant];

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center py-16 px-6 text-center animate-fade-in',
        className
      )}
    >
      <div
        className={cn(
          'w-24 h-24 rounded-full flex items-center justify-center mb-6',
          config.iconBg
        )}
      >
        {icon || config.icon}
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      {description && (
        <p className="text-sm text-gray-500 max-w-sm mb-6">{description}</p>
      )}
      {action && (
        <button
          onClick={action.onClick}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white text-sm font-medium rounded-lg transition-all duration-200 shadow-sm hover:shadow-md active:scale-95"
        >
          {action.icon || <Plus className="w-4 h-4" />}
          {action.label}
        </button>
      )}
    </div>
  );
};

export default EmptyState;
