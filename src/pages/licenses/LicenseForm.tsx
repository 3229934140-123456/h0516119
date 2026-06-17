import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Package, Save, X } from 'lucide-react';
import { Modal } from '@/components/Modal/Modal';
import { LicenseTypeLabels } from '@/services/types';
import type { License, LicenseType } from '@/services/types';
import { cn } from '@/lib/utils';

interface LicenseFormData {
  productName: string;
  version: string;
  vendor: string;
  purchaseQuantity: number;
  purchaseDate: string;
  expiryDate: string;
  licenseType: LicenseType;
  cost: number;
  purchaseOrder: string;
  description?: string;
}

interface LicenseFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: LicenseFormData) => Promise<void>;
  initialData?: License | null;
  isLoading?: boolean;
}

const LicenseForm: React.FC<LicenseFormProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  isLoading = false,
}) => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<LicenseFormData>({
    defaultValues: {
      productName: '',
      version: '',
      vendor: '',
      purchaseQuantity: 1,
      purchaseDate: new Date().toISOString().split('T')[0],
      expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      licenseType: 'per_seat',
      cost: 0,
      purchaseOrder: '',
      description: '',
    },
  });

  useEffect(() => {
    if (initialData) {
      reset({
        productName: initialData.productName,
        version: initialData.version,
        vendor: initialData.vendor,
        purchaseQuantity: initialData.purchaseQuantity,
        purchaseDate: initialData.purchaseDate,
        expiryDate: initialData.expiryDate,
        licenseType: initialData.licenseType,
        cost: initialData.cost,
        purchaseOrder: initialData.purchaseOrder,
        description: initialData.description || '',
      });
    } else if (isOpen) {
      reset();
    }
  }, [initialData, isOpen, reset]);

  const handleFormSubmit = async (data: LicenseFormData) => {
    await onSubmit(data);
    reset();
  };

  const inputClass = (hasError: boolean) => cn(
    'w-full px-4 py-2.5 border rounded-lg text-sm transition-all duration-200',
    'focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500',
    hasError ? 'border-danger-500 bg-danger-50' : 'border-gray-200 bg-white hover:border-gray-300'
  );

  const labelClass = 'block text-sm font-medium text-gray-700 mb-1.5';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? '编辑许可证' : '新建许可证'}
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
            form="license-form"
            disabled={isLoading || !isDirty}
            className="px-4 py-2.5 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isLoading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {initialData ? '保存修改' : '创建许可证'}
          </button>
        </>
      }
    >
      <form
        id="license-form"
        onSubmit={handleSubmit(handleFormSubmit)}
        className="space-y-6"
      >
        <div className="flex items-center gap-3 p-4 bg-primary-50 rounded-lg">
          <div className="p-2 bg-primary-100 rounded-lg">
            <Package className="w-5 h-5 text-primary-600" />
          </div>
          <div>
            <p className="text-sm font-medium text-primary-900">
              {initialData ? '编辑软件许可证信息' : '录入新的软件许可证'}
            </p>
            <p className="text-xs text-primary-600">
              请填写软件许可证的详细信息
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>
              产品名称 <span className="text-danger-500">*</span>
            </label>
            <input
              type="text"
              placeholder="例如：Adobe Photoshop"
              className={inputClass(!!errors.productName)}
              {...register('productName', {
                required: '请输入产品名称',
                maxLength: { value: 100, message: '产品名称不能超过100个字符' },
              })}
            />
            {errors.productName && (
              <p className="mt-1 text-xs text-danger-500">{errors.productName.message}</p>
            )}
          </div>

          <div>
            <label className={labelClass}>
              版本号 <span className="text-danger-500">*</span>
            </label>
            <input
              type="text"
              placeholder="例如：2024 或 15.0"
              className={inputClass(!!errors.version)}
              {...register('version', {
                required: '请输入版本号',
                maxLength: { value: 50, message: '版本号不能超过50个字符' },
              })}
            />
            {errors.version && (
              <p className="mt-1 text-xs text-danger-500">{errors.version.message}</p>
            )}
          </div>

          <div>
            <label className={labelClass}>
              供应商 <span className="text-danger-500">*</span>
            </label>
            <input
              type="text"
              placeholder="例如：Adobe"
              className={inputClass(!!errors.vendor)}
              {...register('vendor', {
                required: '请输入供应商名称',
                maxLength: { value: 100, message: '供应商名称不能超过100个字符' },
              })}
            />
            {errors.vendor && (
              <p className="mt-1 text-xs text-danger-500">{errors.vendor.message}</p>
            )}
          </div>

          <div>
            <label className={labelClass}>
              授权方式 <span className="text-danger-500">*</span>
            </label>
            <select
              className={inputClass(!!errors.licenseType)}
              {...register('licenseType', { required: '请选择授权方式' })}
            >
              {Object.entries(LicenseTypeLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            {errors.licenseType && (
              <p className="mt-1 text-xs text-danger-500">{errors.licenseType.message}</p>
            )}
          </div>

          <div>
            <label className={labelClass}>
              购买数量 <span className="text-danger-500">*</span>
            </label>
            <input
              type="number"
              min="1"
              placeholder="例如：50"
              className={inputClass(!!errors.purchaseQuantity)}
              {...register('purchaseQuantity', {
                required: '请输入购买数量',
                min: { value: 1, message: '购买数量至少为1' },
                valueAsNumber: true,
              })}
            />
            {errors.purchaseQuantity && (
              <p className="mt-1 text-xs text-danger-500">{errors.purchaseQuantity.message}</p>
            )}
          </div>

          <div>
            <label className={labelClass}>
              采购金额（元） <span className="text-danger-500">*</span>
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="例如：50000"
              className={inputClass(!!errors.cost)}
              {...register('cost', {
                required: '请输入采购金额',
                min: { value: 0, message: '采购金额不能为负数' },
                valueAsNumber: true,
              })}
            />
            {errors.cost && (
              <p className="mt-1 text-xs text-danger-500">{errors.cost.message}</p>
            )}
          </div>

          <div>
            <label className={labelClass}>
              采购日期 <span className="text-danger-500">*</span>
            </label>
            <input
              type="date"
              className={inputClass(!!errors.purchaseDate)}
              {...register('purchaseDate', { required: '请选择采购日期' })}
            />
            {errors.purchaseDate && (
              <p className="mt-1 text-xs text-danger-500">{errors.purchaseDate.message}</p>
            )}
          </div>

          <div>
            <label className={labelClass}>
              到期日期 <span className="text-danger-500">*</span>
            </label>
            <input
              type="date"
              className={inputClass(!!errors.expiryDate)}
              {...register('expiryDate', { required: '请选择到期日期' })}
            />
            {errors.expiryDate && (
              <p className="mt-1 text-xs text-danger-500">{errors.expiryDate.message}</p>
            )}
          </div>

          <div>
            <label className={labelClass}>
              采购订单号 <span className="text-danger-500">*</span>
            </label>
            <input
              type="text"
              placeholder="例如：PO-2024-001"
              className={inputClass(!!errors.purchaseOrder)}
              {...register('purchaseOrder', {
                required: '请输入采购订单号',
                maxLength: { value: 50, message: '订单号不能超过50个字符' },
              })}
            />
            {errors.purchaseOrder && (
              <p className="mt-1 text-xs text-danger-500">{errors.purchaseOrder.message}</p>
            )}
          </div>
        </div>

        <div>
          <label className={labelClass}>备注说明</label>
          <textarea
            rows={3}
            placeholder="可选：填写许可证的其他说明信息..."
            className={inputClass(false)}
            {...register('description', {
              maxLength: { value: 500, message: '备注不能超过500个字符' },
            })}
          />
          {errors.description && (
            <p className="mt-1 text-xs text-danger-500">{errors.description.message}</p>
          )}
        </div>
      </form>
    </Modal>
  );
};

export default LicenseForm;
