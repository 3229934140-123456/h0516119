import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToastStore } from '@/store/useToastStore';

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastConfig {
  icon: typeof CheckCircle;
  bgColor: string;
  borderColor: string;
  iconColor: string;
}

const toastConfigs: Record<ToastType, ToastConfig> = {
  success: {
    icon: CheckCircle,
    bgColor: 'bg-success-50',
    borderColor: 'border-success-500',
    iconColor: 'text-success-500',
  },
  error: {
    icon: XCircle,
    bgColor: 'bg-danger-50',
    borderColor: 'border-danger-500',
    iconColor: 'text-danger-500',
  },
  warning: {
    icon: AlertTriangle,
    bgColor: 'bg-warning-50',
    borderColor: 'border-warning-500',
    iconColor: 'text-warning-500',
  },
  info: {
    icon: Info,
    bgColor: 'bg-primary-50',
    borderColor: 'border-primary-500',
    iconColor: 'text-primary-500',
  },
};

export default function ToastContainer() {
  const { toasts, removeToast } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-20 right-4 z-[100] flex flex-col gap-3 max-w-sm w-full pointer-events-none">
      {toasts.map((toast, index) => {
        const config = toastConfigs[toast.type as ToastType];
        const Icon = config.icon;
        return (
          <div
            key={toast.id}
            className={cn(
              'pointer-events-auto flex items-start gap-3 p-4 rounded-lg shadow-lg border-l-4 backdrop-blur-sm',
              config.bgColor,
              config.borderColor,
              'animate-slide-up'
            )}
            style={{
              animationDelay: `${index * 100}ms`,
            }}
          >
            <Icon className={cn('h-5 w-5 flex-shrink-0 mt-0.5', config.iconColor)} />
            <p className="flex-1 text-sm text-gray-800 leading-relaxed">
              {toast.message}
            </p>
            <button
              onClick={() => removeToast(toast.id)}
              className="flex-shrink-0 p-1 rounded hover:bg-black/5 transition-colors"
            >
              <X className="h-4 w-4 text-gray-500 hover:text-gray-700" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export { ToastContainer };
