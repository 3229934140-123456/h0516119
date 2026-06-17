import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  text?: string;
  variant?: 'base' | 'overlay' | 'fullpage';
}

const sizeClasses = {
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-10 h-10',
};

const textSizeClasses = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-base',
};

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'md',
  className,
  text,
  variant = 'base',
}) => {
  const spinnerContent = (
    <div className="flex flex-col items-center justify-center gap-3 animate-fade-in">
      <Loader2
        className={cn(
          'animate-spin text-primary-500',
          sizeClasses[size],
          className
        )}
      />
      {text && (
        <span className={cn('text-gray-500 font-medium', textSizeClasses[size])}>
          {text}
        </span>
      )}
    </div>
  );

  if (variant === 'overlay') {
    return (
      <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-50 transition-opacity duration-300">
        {spinnerContent}
      </div>
    );
  }

  if (variant === 'fullpage') {
    return (
      <div className="min-h-[400px] flex items-center justify-center animate-fade-in">
        {spinnerContent}
      </div>
    );
  }

  return spinnerContent;
};

interface LoadingOverlayProps {
  visible: boolean;
  text?: string;
  className?: string;
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
  visible,
  text = '加载中...',
  className,
}) => {
  if (!visible) return null;

  return (
    <div
      className={cn(
        'absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-50 transition-opacity duration-300',
        className
      )}
    >
      <LoadingSpinner size="lg" text={text} />
    </div>
  );
};

interface LoadingPageProps {
  text?: string;
  className?: string;
}

export const LoadingPage: React.FC<LoadingPageProps> = ({
  text = '加载中...',
  className,
}) => {
  return (
    <div
      className={cn(
        'min-h-[400px] flex items-center justify-center animate-fade-in',
        className
      )}
    >
      <LoadingSpinner size="lg" text={text} />
    </div>
  );
};

export default LoadingSpinner;
