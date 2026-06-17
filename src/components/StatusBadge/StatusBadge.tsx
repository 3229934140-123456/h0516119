import React from 'react';
import { CheckCircle, AlertTriangle, XCircle, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { LicenseStatus, ApplicationStatus } from '@/services/types';

interface StatusBadgeProps {
  status: LicenseStatus | ApplicationStatus;
  type?: 'license' | 'application';
  className?: string;
}

const licenseStatusConfig = {
  active: {
    label: '正常',
    icon: CheckCircle,
    className: 'bg-success-50 text-success-600 border-success-500/30',
  },
  expiring_soon: {
    label: '即将到期',
    icon: AlertTriangle,
    className: 'bg-warning-50 text-warning-600 border-warning-500/30',
  },
  expired: {
    label: '已过期',
    icon: XCircle,
    className: 'bg-danger-50 text-danger-600 border-danger-500/30',
  },
};

const applicationStatusConfig = {
  pending: {
    label: '待审批',
    icon: Clock,
    className: 'bg-warning-50 text-warning-600 border-warning-500/30',
  },
  approved: {
    label: '已通过',
    icon: CheckCircle,
    className: 'bg-success-50 text-success-600 border-success-500/30',
  },
  rejected: {
    label: '已拒绝',
    icon: XCircle,
    className: 'bg-danger-50 text-danger-600 border-danger-500/30',
  },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, type = 'license', className }) => {
  const config = type === 'license' ? licenseStatusConfig : applicationStatusConfig;
  const statusConfig = config[status];
  const Icon = statusConfig.icon;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-all duration-200',
        statusConfig.className,
        className
      )}
    >
      <Icon className="w-3.5 h-3.5" />
      {statusConfig.label}
    </span>
  );
};

export default StatusBadge;
