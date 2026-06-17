import React from 'react';
import { AlertTriangle, CheckCircle, HelpCircle, Trash2 } from 'lucide-react';
import { Modal } from '../Modal/Modal';
import { cn } from '@/lib/utils';

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description?: string;
  message?: string;
  children?: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'success' | 'info';
  isLoading?: boolean;
  confirmButtonClassName?: string;
  cancelButtonClassName?: string;
}

const variantConfig = {
  danger: {
    icon: <Trash2 className="w-8 h-8 text-danger-500" />,
    iconBg: 'bg-danger-50',
    confirmButtonClass: 'bg-danger-500 hover:bg-danger-600 text-white',
  },
  warning: {
    icon: <AlertTriangle className="w-8 h-8 text-warning-500" />,
    iconBg: 'bg-warning-50',
    confirmButtonClass: 'bg-warning-500 hover:bg-warning-600 text-white',
  },
  success: {
    icon: <CheckCircle className="w-8 h-8 text-success-500" />,
    iconBg: 'bg-success-50',
    confirmButtonClass: 'bg-success-500 hover:bg-success-600 text-white',
  },
  info: {
    icon: <HelpCircle className="w-8 h-8 text-primary-500" />,
    iconBg: 'bg-primary-50',
    confirmButtonClass: 'bg-primary-500 hover:bg-primary-600 text-white',
  },
};

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  message,
  children,
  confirmText = '确认',
  cancelText = '取消',
  variant = 'info',
  isLoading = false,
  confirmButtonClassName,
  cancelButtonClassName,
}) => {
  const displayMessage = description ?? message;
  const config = variantConfig[variant];

  const handleConfirm = () => {
    if (!isLoading) {
      onConfirm();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      showCloseButton={false}
      closeOnOverlayClick={!isLoading}
      closeOnEsc={!isLoading}
      footer={
        <>
          <button
            onClick={onClose}
            disabled={isLoading}
            className={cn(
              'px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200',
              'bg-gray-100 text-gray-700 hover:bg-gray-200',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              cancelButtonClassName
            )}
          >
            {cancelText}
          </button>
          <button
            onClick={handleConfirm}
            disabled={isLoading}
            className={cn(
              'px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              'flex items-center gap-2',
              config.confirmButtonClass,
              confirmButtonClassName
            )}
          >
            {isLoading && (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            )}
            {confirmText}
          </button>
        </>
      }
    >
      <div className="flex flex-col items-center text-center">
        <div
          className={cn(
            'w-16 h-16 rounded-full flex items-center justify-center mb-4',
            config.iconBg
          )}
        >
          {config.icon}
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
        {displayMessage && (
          <p className="text-sm text-gray-500">{displayMessage}</p>
        )}
        {children}
      </div>
    </Modal>
  );
};

export default ConfirmDialog;
