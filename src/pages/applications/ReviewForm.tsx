import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { CheckCircle, XCircle, X, Send, AlertTriangle } from 'lucide-react';
import { Modal } from '@/components/Modal/Modal';
import type { Application, License, User } from '@/services/types';
import { LicenseTypeLabels, ApplicationStatusLabels, UserRoleLabels } from '@/services/types';
import { cn } from '@/lib/utils';
import { formatDateTime } from '@/utils/dateUtils';

interface ReviewFormData {
  comment: string;
}

interface ReviewFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (status: 'approved' | 'rejected', comment: string) => Promise<void>;
  application: Application;
  license: License | undefined;
  user: User | undefined;
  isLoading?: boolean;
}

const ReviewForm: React.FC<ReviewFormProps> = ({
  isOpen,
  onClose,
  onSubmit,
  application,
  license,
  user,
  isLoading = false,
}) => {
  const [action, setAction] = useState<'approved' | 'rejected' | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<ReviewFormData>({
    defaultValues: {
      comment: '',
    },
  });

  const handleApprove = async (data: ReviewFormData) => {
    setAction('approved');
    await onSubmit('approved', data.comment);
    reset();
    setAction(null);
  };

  const handleReject = async (data: ReviewFormData) => {
    setAction('rejected');
    await onSubmit('rejected', data.comment);
    reset();
    setAction(null);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
      minimumFractionDigits: 0,
    }).format(value);
  };

  const availableQuantity = license ? license.purchaseQuantity - license.allocatedQuantity : 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="审批申请"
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
            form="review-form-reject"
            disabled={isLoading}
            className="px-4 py-2.5 text-sm font-medium text-white bg-danger-500 rounded-lg hover:bg-danger-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isLoading && action === 'rejected' ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <XCircle className="w-4 h-4" />
            )}
            拒绝
          </button>
          <button
            type="submit"
            form="review-form-approve"
            disabled={isLoading || availableQuantity === 0}
            className={cn(
              'px-4 py-2.5 text-sm font-medium text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2',
              availableQuantity === 0
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-success-500 hover:bg-success-600'
            )}
          >
            {isLoading && action === 'approved' ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <CheckCircle className="w-4 h-4" />
            )}
            通过
          </button>
        </>
      }
    >
      <div className="space-y-6">
        <div className="p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center">
              <span className="text-lg font-bold text-primary-600">
                {user?.name.charAt(0)}
              </span>
            </div>
            <div>
              <p className="font-medium text-gray-900">{user?.name}</p>
              <p className="text-sm text-gray-500">
                {user?.department} · {user?.role && UserRoleLabels[user.role]}
              </p>
            </div>
            <div className="ml-auto text-right">
              <p className="text-sm text-gray-500">申请时间</p>
              <p className="text-sm font-medium text-gray-900">
                {formatDateTime(application.submittedAt)}
              </p>
            </div>
          </div>
        </div>

        {license && (
          <div className="p-4 border border-gray-200 rounded-lg">
            <h4 className="text-sm font-medium text-gray-900 mb-3">申请的软件</h4>
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 rounded-lg bg-primary-50 flex items-center justify-center">
                <span className="text-2xl font-bold text-primary-600">
                  {license.productName.charAt(0)}
                </span>
              </div>
              <div className="flex-1">
                <p className="font-medium text-gray-900">
                  {license.productName} <span className="text-gray-500 font-normal">{license.version}</span>
                </p>
                <p className="text-sm text-gray-500 mt-0.5">
                  {license.vendor} · {LicenseTypeLabels[license.licenseType]}
                </p>
                <div className="mt-3 grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">总授权：</span>
                    <span className="text-gray-900 font-medium">{license.purchaseQuantity}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">已分配：</span>
                    <span className="text-gray-900 font-medium">{license.allocatedQuantity}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">可用：</span>
                    <span className={cn(
                      'font-medium',
                      availableQuantity > 0 ? 'text-success-600' : 'text-danger-600'
                    )}>
                      {availableQuantity}
                    </span>
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-2 text-sm">
                  <span className="text-gray-500">采购金额：</span>
                  <span className="text-gray-900 font-medium">{formatCurrency(license.cost)}</span>
                  <span className="mx-2 text-gray-300">|</span>
                  <span className="text-gray-500">到期日期：</span>
                  <span className="text-gray-900">{license.expiryDate}</span>
                </div>
              </div>
            </div>

            {availableQuantity === 0 && (
              <div className="mt-4 p-3 bg-danger-50 rounded-lg border border-danger-100">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-5 h-5 text-danger-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-danger-900">授权不足</p>
                    <p className="text-xs text-danger-700 mt-0.5">
                      该许可证已无可用授权，无法通过此申请。请先采购更多授权或回收闲置授权。
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="p-4 bg-gray-50 rounded-lg">
          <h4 className="text-sm font-medium text-gray-900 mb-2">申请理由</h4>
          <p className="text-sm text-gray-700 leading-relaxed">
            {application.reason || '（未填写申请理由）'}
          </p>
        </div>

        <form id="review-form-approve" onSubmit={handleSubmit(handleApprove)} className="hidden" />
        <form id="review-form-reject" onSubmit={handleSubmit(handleReject)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              审批意见 {action === 'rejected' && <span className="text-danger-500">*</span>}
            </label>
            <textarea
              rows={3}
              placeholder="请输入审批意见（拒绝时必填）..."
              className={cn(
                'w-full px-4 py-2.5 border rounded-lg text-sm transition-all duration-200',
                'focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500',
                errors.comment ? 'border-danger-500 bg-danger-50' : 'border-gray-200 bg-white hover:border-gray-300'
              )}
              {...register('comment', {
                required: action === 'rejected' ? '请输入拒绝理由' : false,
              })}
            />
            {errors.comment && (
              <p className="mt-1 text-xs text-danger-500">{errors.comment.message}</p>
            )}
          </div>
        </form>

        <div className="p-4 bg-warning-50 rounded-lg border border-warning-100">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-warning-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-warning-900">审批须知</p>
              <ul className="text-xs text-warning-700 mt-1 space-y-1">
                <li>• 通过申请后，系统将自动为申请人分配一个软件授权</li>
                <li>• 请确保有足够的可用授权数量</li>
                <li>• 拒绝申请时请填写明确的拒绝理由</li>
                <li>• 审批操作不可撤销，请谨慎处理</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default ReviewForm;
