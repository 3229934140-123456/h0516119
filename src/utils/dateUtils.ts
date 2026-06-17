import {
  differenceInDays,
  format,
  parseISO,
  isBefore,
  isToday,
  addDays,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
} from 'date-fns';
import { zhCN } from 'date-fns/locale';
import type { LicenseStatus } from '@/services/types';

export const formatDate = (date: string | Date, fmt: string = 'yyyy-MM-dd'): string => {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, fmt, { locale: zhCN });
};

export const formatDateTime = (date: string | Date): string => {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, 'yyyy-MM-dd HH:mm:ss', { locale: zhCN });
};

export const getDaysUntilExpiry = (expiryDate: string): number => {
  return differenceInDays(parseISO(expiryDate), new Date());
};

export const getLicenseStatus = (expiryDate: string): LicenseStatus => {
  const days = getDaysUntilExpiry(expiryDate);
  if (days < 0) return 'expired';
  if (days <= 60) return 'expiring_soon';
  return 'active';
};

export const getStatusColor = (status: LicenseStatus): string => {
  switch (status) {
    case 'active':
      return 'success';
    case 'expiring_soon':
      return 'warning';
    case 'expired':
      return 'danger';
  }
};

export const getStatusBgColor = (status: LicenseStatus): string => {
  switch (status) {
    case 'active':
      return 'bg-success-50 text-success-600';
    case 'expiring_soon':
      return 'bg-warning-50 text-warning-600';
    case 'expired':
      return 'bg-danger-50 text-danger-600';
  }
};

export const isExpiringSoon = (expiryDate: string, days: number = 60): boolean => {
  const expiry = parseISO(expiryDate);
  const threshold = addDays(new Date(), days);
  return isBefore(expiry, threshold) && !isBefore(expiry, new Date());
};

export const isExpired = (expiryDate: string): boolean => {
  return isBefore(parseISO(expiryDate), new Date()) && !isToday(parseISO(expiryDate));
};

export const getDaysLabel = (days: number): string => {
  if (days < 0) return `已过期 ${Math.abs(days)} 天`;
  if (days === 0) return '今天到期';
  if (days === 1) return '明天到期';
  return `剩余 ${days} 天`;
};

export const getMonthDays = (year: number, month: number): Date[] => {
  const start = startOfMonth(new Date(year, month - 1));
  const end = endOfMonth(new Date(year, month - 1));
  return eachDayOfInterval({ start, end });
};

export const getMonthName = (month: number): string => {
  return format(new Date(2024, month - 1, 1), 'M月', { locale: zhCN });
};

export const getFullMonthName = (year: number, month: number): string => {
  return format(new Date(year, month - 1, 1), 'yyyy年M月', { locale: zhCN });
};

export const formatCurrency = (amount: number, currency: string = 'CNY'): string => {
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
};
