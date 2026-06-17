import React, { useState } from 'react';
import { Calendar, DollarSign, Save, X } from 'lucide-react';
import { Modal } from '@/components/Modal/Modal';
import type { License } from '@/services/types';
import { cn } from '@/lib/utils';
import { formatDate, getDaysUntilExpiry, getDaysLabel } from '@/utils/dateUtils';

interface RenewFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (newExpiryDate: string, newCost?: number) => Promise<void>;
  license: License;
  isLoading?: boolean;
}

const RenewForm: React.FC<RenewFormProps> = ({
  isOpen,
  onClose,
  onSubmit,
  license,
  isLoading = false,
}) => {
  const [newExpiryDate, setNewExpiryDate] = useState('');
  const [newCost, setNewCost] = useState<string>('');
  const [errors, setErrors] = useState<{ expiryDate?: string; cost?: string }>({});

  const currentDays = getDaysUntilExpiry(license.expiryDate);

  const quickDates = [
    { label: '续期1年', days: 365 },
    { label: '续期2年', days: 730 },
    { label: '续期3年', days: 1095 },
  ];

  const handleQuickDate = (days: number) => {
    const currentExpiry = new Date(license.expiryDate);
    const newDate = new Date(currentExpiry.getTime() + days * 24 * 60 * 60 * 1000);
    setNewExpiryDate(newDate.toISOString().split('T')[0]);
  };

  const validate = () => {
    const newErrors: { expiryDate?: string; cost?: string } = {};

    if (!newExpiryDate) {
      newErrors.expiryDate = '请选择新的到期日期';
    } else {
      const newDate = new Date(newExpiryDate);
      const currentDate = new Date(license.expiryDate);
      if (newDate <= currentDate) {
        newErrors.expiryDate = '新的到期日期必须晚于当前到期日期';
      }
    }

    if (newCost && parseFloat(newCost) < 0) {
      newErrors.cost = '采购金额不能为负数';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const costValue = newCost ? parseFloat(newCost) : undefined;
    await onSubmit(newExpiryDate, costValue);
    setNewExpiryDate('');
    setNewCost('');
    setErrors({});
  };

  const inputClass = (hasError: boolean) => cn(
    'w-full px-4 py-2.5 border rounded-lg text-sm transition-all duration-200',
    'focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500',
    hasError ? 'border-danger-500 bg-danger-50' : 'border-gray-200 bg-white hover:border-gray-300'
  );

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
      minimumFractionDigits: 0,
    }).format(value);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`续期 - ${license.productName}`}
      size="md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50"
          >
            <X className="w-4 h-4 inline mr-2" />
            取消
          </button>
          <button
            type="submit"
            form="renew-form"
            disabled={isLoading || !newExpiryDate}
            className="px-4 py-2.5 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isLoading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            确认续期
          </button>
        </>
      }
    >
      <form id="renew-form" onSubmit={handleSubmit} className="space-y-6">
        <div className="p-4 bg-warning-50 rounded-lg border border-warning-100">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-warning-100 rounded-lg">
              <Calendar className="w-5 h-5 text-warning-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-warning-900">当前许可证状态</p>
              <p className="text-xs text-warning-600 mt-0.5">
                当前到期日：{formatDate(license.expiryDate)} · {getDaysLabel(currentDays)}
              </p>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">快速选择续期时长</label>
          <div className="grid grid-cols-3 gap-3">
            {quickDates.map((item) => (
              <button
                key={item.days}
                type="button"
                onClick={() => handleQuickDate(item.days)}
                className={cn(
                  'p-3 border rounded-lg text-center transition-all',
                  'hover:border-primary-300 hover:bg-primary-50',
                  newExpiryDate === new Date(new Date(license.expiryDate).getTime() + item.days * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
                    ? 'border-primary-500 bg-primary-50 text-primary-700'
                    : 'border-gray-200 bg-white text-gray-700'
                )}
              >
                <p className="text-sm font-medium">{item.label}</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  至 {formatDate(new Date(new Date(license.expiryDate).getTime() + item.days * 24 * 60 * 60 * 1000).toISOString().split('T')[0])}
                </p>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            新的到期日期 <span className="text-danger-500">*</span>
          </label>
          <input
            type="date"
            value={newExpiryDate}
            onChange={(e) => setNewExpiryDate(e.target.value)}
            min={new Date(license.expiryDate).toISOString().split('T')[0]}
            className={inputClass(!!errors.expiryDate)}
          />
          {errors.expiryDate && (
            <p className="mt-1 text-xs text-danger-500">{errors.expiryDate}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            续期采购金额（元）
          </label>
          <div className="relative">
            <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="number"
              value={newCost}
              onChange={(e) => setNewCost(e.target.value)}
              min="0"
              step="0.01"
              placeholder={`可选，原采购金额 ${formatCurrency(license.cost)}`}
              className={cn(inputClass(!!errors.cost), 'pl-10')}
            />
          </div>
          {errors.cost && (
            <p className="mt-1 text-xs text-danger-500">{errors.cost}</p>
          )}
          <p className="mt-1 text-xs text-gray-500">
            如不填写则沿用原采购金额
          </p>
        </div>

        {newExpiryDate && (
          <div className="p-4 bg-primary-50 rounded-lg">
            <p className="text-sm font-medium text-primary-900 mb-2">续期预览</p>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">许可证</span>
                <span className="font-medium text-gray-900">{license.productName} {license.version}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">原到期日</span>
                <span className="text-gray-900">{formatDate(license.expiryDate)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">新到期日</span>
                <span className="font-medium text-primary-600">{formatDate(newExpiryDate)}</span>
              </div>
              {newCost && (
                <div className="flex justify-between">
                  <span className="text-gray-600">续期金额</span>
                  <span className="font-medium text-gray-900">{formatCurrency(parseFloat(newCost))}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
};

export default RenewForm;
