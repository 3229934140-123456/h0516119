import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Send, X, Package, AlertCircle, CheckCircle } from 'lucide-react';
import { Modal } from '@/components/Modal/Modal';
import { useLicenseStore } from '@/store/useLicenseStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useToast } from '@/store/useToastStore';
import { LicenseTypeLabels } from '@/services/types';
import type { License } from '@/services/types';
import { cn } from '@/lib/utils';

interface ApplicationFormData {
  licenseId: string;
  reason: string;
}

interface ApplicationFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: ApplicationFormData) => Promise<void>;
  isLoading?: boolean;
}

const ApplicationForm: React.FC<ApplicationFormProps> = ({
  isOpen,
  onClose,
  onSubmit,
  isLoading = false,
}) => {
  const { getAvailableLicenses } = useLicenseStore();
  const { currentUser } = useAuthStore();
  const { showToast } = useToast();
  const [availableLicenses, setAvailableLicenses] = useState<License[]>([]);
  const [selectedLicense, setSelectedLicense] = useState<License | null>(null);
  const [loadingLicenses, setLoadingLicenses] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isDirty },
  } = useForm<ApplicationFormData>({
    defaultValues: {
      licenseId: '',
      reason: '',
    },
  });

  const selectedLicenseId = watch('licenseId');

  useEffect(() => {
    if (isOpen) {
      loadAvailableLicenses();
    } else {
      reset();
      setSelectedLicense(null);
    }
  }, [isOpen, reset]);

  useEffect(() => {
    const license = availableLicenses.find(l => l.id === selectedLicenseId);
    setSelectedLicense(license || null);
  }, [selectedLicenseId, availableLicenses]);

  const loadAvailableLicenses = async () => {
    setLoadingLicenses(true);
    try {
      const licenses = await getAvailableLicenses();
      setAvailableLicenses(licenses);
    } catch (error) {
      showToast({ type: 'error', title: '获取可申请许可证失败' });
    } finally {
      setLoadingLicenses(false);
    }
  };

  const handleFormSubmit = async (data: ApplicationFormData) => {
    if (!currentUser) return;
    await onSubmit(data);
    reset();
  };

  const inputClass = (hasError: boolean) => cn(
    'w-full px-4 py-2.5 border rounded-lg text-sm transition-all duration-200',
    'focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500',
    hasError ? 'border-danger-500 bg-danger-50' : 'border-gray-200 bg-white hover:border-gray-300'
  );

  const labelClass = 'block text-sm font-medium text-gray-700 mb-1.5';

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
      title="申请软件授权"
      size="lg"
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
            form="application-form"
            disabled={isLoading || !isDirty || availableLicenses.length === 0}
            className="px-4 py-2.5 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isLoading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            提交申请
          </button>
        </>
      }
    >
      <form
        id="application-form"
        onSubmit={handleSubmit(handleFormSubmit)}
        className="space-y-6"
      >
        <div className="p-4 bg-primary-50 rounded-lg">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-primary-100 rounded-lg">
              <Package className="w-5 h-5 text-primary-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-primary-900">申请软件使用授权</p>
              <p className="text-xs text-primary-600 mt-0.5">
                提交申请后，管理员将在1-3个工作日内审批
              </p>
            </div>
          </div>
        </div>

        {currentUser && (
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-500">
              申请人：<span className="font-medium text-gray-900">{currentUser.name}</span>
              <span className="mx-2 text-gray-300">|</span>
              部门：<span className="font-medium text-gray-900">{currentUser.department}</span>
            </p>
          </div>
        )}

        <div>
          <label className={labelClass}>
            选择软件 <span className="text-danger-500">*</span>
          </label>
          {loadingLicenses ? (
            <div className="flex items-center justify-center py-8 border border-gray-200 rounded-lg">
              <div className="w-5 h-5 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
              <span className="ml-2 text-sm text-gray-500">加载中...</span>
            </div>
          ) : availableLicenses.length === 0 ? (
            <div className="p-6 border border-danger-200 bg-danger-50 rounded-lg text-center">
              <AlertCircle className="w-8 h-8 text-danger-500 mx-auto mb-2" />
              <p className="text-sm font-medium text-danger-900">暂无可申请的许可证</p>
              <p className="text-xs text-danger-600 mt-1">
                所有许可证的授权已分配完毕，请联系管理员申请采购
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-64 overflow-y-auto pr-2">
              {availableLicenses.map((license) => {
                const available = license.purchaseQuantity - license.allocatedQuantity;
                const usageRate = license.purchaseQuantity > 0 ? license.allocatedQuantity / license.purchaseQuantity : 0;
                return (
                  <label
                    key={license.id}
                    className={cn(
                      'flex items-start gap-4 p-4 border-2 rounded-lg cursor-pointer transition-all',
                      selectedLicenseId === license.id
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    )}
                  >
                    <input
                      type="radio"
                      value={license.id}
                      {...register('licenseId', { required: '请选择要申请的软件' })}
                      className="mt-1 w-4 h-4 text-primary-600 border-gray-300 focus:ring-primary-500"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-medium text-gray-900">
                            {license.productName} <span className="text-gray-500 font-normal">{license.version}</span>
                          </p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {license.vendor} · {LicenseTypeLabels[license.licenseType]}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium text-success-600">
                            剩余 {available} 个
                          </p>
                          <p className="text-xs text-gray-400 mt-0.5">
                            使用率 {(usageRate * 100).toFixed(0)}%
                          </p>
                        </div>
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className={cn(
                              'h-full rounded-full',
                              usageRate >= 0.9 ? 'bg-danger-500' : 'bg-primary-500'
                            )}
                            style={{ width: `${Math.min(usageRate * 100, 100)}%` }}
                          />
                        </div>
                        <span className="text-xs text-gray-500 whitespace-nowrap">
                          {license.allocatedQuantity}/{license.purchaseQuantity}
                        </span>
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          )}
          {errors.licenseId && (
            <p className="mt-1 text-xs text-danger-500">{errors.licenseId.message}</p>
          )}
        </div>

        {selectedLicense && (
          <div className="p-4 bg-gray-50 rounded-lg space-y-2">
            <h4 className="text-sm font-medium text-gray-900">软件详情</h4>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <span className="text-gray-500">采购金额：</span>
                <span className="text-gray-900 font-medium">{formatCurrency(selectedLicense.cost)}</span>
              </div>
              <div>
                <span className="text-gray-500">单份成本：</span>
                <span className="text-gray-900 font-medium">
                  {formatCurrency(selectedLicense.purchaseQuantity > 0 ? selectedLicense.cost / selectedLicense.purchaseQuantity : 0)}
                </span>
              </div>
              <div>
                <span className="text-gray-500">采购日期：</span>
                <span className="text-gray-900">{selectedLicense.purchaseDate}</span>
              </div>
              <div>
                <span className="text-gray-500">到期日期：</span>
                <span className="text-gray-900">{selectedLicense.expiryDate}</span>
              </div>
            </div>
            {selectedLicense.description && (
              <div className="pt-2 border-t border-gray-200">
                <span className="text-gray-500 text-sm">备注：</span>
                <span className="text-gray-600 text-sm">{selectedLicense.description}</span>
              </div>
            )}
          </div>
        )}

        <div>
          <label className={labelClass}>
            申请理由 <span className="text-danger-500">*</span>
          </label>
          <textarea
            rows={4}
            placeholder="请详细说明申请使用该软件的原因和用途..."
            className={inputClass(!!errors.reason)}
            {...register('reason', {
              required: '请填写申请理由',
              minLength: { value: 10, message: '申请理由至少10个字符' },
              maxLength: { value: 500, message: '申请理由不能超过500个字符' },
            })}
          />
          {errors.reason && (
            <p className="mt-1 text-xs text-danger-500">{errors.reason.message}</p>
          )}
          <p className="mt-1 text-xs text-gray-400">
            已输入 {watch('reason')?.length || 0}/500 字符
          </p>
        </div>

        <div className="p-4 bg-warning-50 rounded-lg border border-warning-100">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-warning-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-warning-900">注意事项</p>
              <ul className="text-xs text-warning-700 mt-1 space-y-1">
                <li>• 请确保申请理由真实有效，虚假申请将被拒绝</li>
                <li>• 审批通过后，授权将自动分配到您的账户</li>
                <li>• 离职时请及时归还软件授权</li>
              </ul>
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default ApplicationForm;
