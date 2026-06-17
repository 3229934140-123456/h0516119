import React, { useEffect, useState } from 'react';
import {
  Package, Calendar, DollarSign, FileText, Users,
  Edit2, Trash2, UserPlus, UserMinus, X
} from 'lucide-react';
import { Modal } from '@/components/Modal/Modal';
import { StatusBadge } from '@/components/StatusBadge/StatusBadge';
import { ConfirmDialog } from '@/components/ConfirmDialog/ConfirmDialog';
import { useLicenseStore } from '@/store/useLicenseStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useToast } from '@/store/useToastStore';
import {
  formatDate, getLicenseStatus, getDaysUntilExpiry,
  getDaysLabel, formatDateTime
} from '@/utils/dateUtils';
import { LicenseTypeLabels, UserRoleLabels } from '@/services/types';
import type { License, Allocation, User } from '@/services/types';
import { cn } from '@/lib/utils';

interface LicenseDetailProps {
  isOpen: boolean;
  onClose: () => void;
  license: License;
  onEdit: () => void;
  onRenew: () => void;
}

const LicenseDetail: React.FC<LicenseDetailProps> = ({
  isOpen,
  onClose,
  license,
  onEdit,
  onRenew,
}) => {
  const { allocations, loading, fetchAllocations, allocateLicense, revokeAllocation } = useLicenseStore();
  const { users, currentUser, hasPermission } = useAuthStore();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'info' | 'allocations'>('info');
  const [allocateDialogOpen, setAllocateDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<string>('');
  const [revokeDialogOpen, setRevokeDialogOpen] = useState(false);
  const [allocationToRevoke, setAllocationToRevoke] = useState<Allocation | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchAllocations(license.id);
    }
  }, [isOpen, license.id, fetchAllocations]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
      minimumFractionDigits: 0,
    }).format(value);
  };

  const availableQuantity = license.purchaseQuantity - license.allocatedQuantity;
  const usageRate = license.purchaseQuantity > 0 ? license.allocatedQuantity / license.purchaseQuantity : 0;
  const status = getLicenseStatus(license.expiryDate);
  const days = getDaysUntilExpiry(license.expiryDate);

  const handleAllocate = async () => {
    if (!selectedUser || !currentUser) return;
    setActionLoading(true);
    try {
      await allocateLicense(license.id, selectedUser, currentUser.id);
      showToast({ type: 'success', title: '授权分配成功' });
      setAllocateDialogOpen(false);
      setSelectedUser('');
    } catch (error) {
      showToast({ type: 'error', title: error instanceof Error ? error.message : '分配失败' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleRevoke = async () => {
    if (!allocationToRevoke || !currentUser) return;
    try {
      await revokeAllocation(allocationToRevoke.id, currentUser.id);
      showToast({ type: 'success', title: '授权已回收' });
      setRevokeDialogOpen(false);
      setAllocationToRevoke(null);
    } catch (error) {
      showToast({ type: 'error', title: error instanceof Error ? error.message : '回收失败' });
    }
  };

  const getActiveAllocations = () => allocations.filter(a => a.status === 'active');
  const getRevokedAllocations = () => allocations.filter(a => a.status === 'revoked');

  const getUserById = (userId: string): User | undefined => users.find(u => u.id === userId);

  const availableUsers = users.filter(user => {
    const activeAllocations = getActiveAllocations();
    return !activeAllocations.some(a => a.userId === user.id);
  });

  const canManage = hasPermission(['admin', 'manager']);

  const InfoItem = ({ label, value, icon: Icon }: { label: string; value: React.ReactNode; icon?: React.ElementType }) => (
    <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
      {Icon && (
        <div className="p-2 bg-white rounded-lg shadow-sm">
          <Icon className="w-4 h-4 text-primary-600" />
        </div>
      )}
      <div>
        <p className="text-xs text-gray-500 font-medium">{label}</p>
        <p className="text-sm text-gray-900 mt-0.5">{value}</p>
      </div>
    </div>
  );

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={license.productName}
        size="xl"
        footer={
          canManage ? (
            <>
              <button
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                关闭
              </button>
              <button
                onClick={onRenew}
                className="px-4 py-2 text-sm font-medium text-white bg-warning-500 rounded-lg hover:bg-warning-600 transition-colors flex items-center gap-2"
              >
                <Calendar className="w-4 h-4" />
                续期
              </button>
              <button
                onClick={onEdit}
                className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-2"
              >
                <Edit2 className="w-4 h-4" />
                编辑
              </button>
            </>
          ) : undefined
        }
      >
        <div className="space-y-6">
          <div className="flex items-start justify-between p-4 bg-gradient-to-r from-primary-50 to-primary-100/50 rounded-xl">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl bg-white flex items-center justify-center shadow-sm">
                <Package className="w-8 h-8 text-primary-600" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">{license.productName}</h2>
                <p className="text-sm text-gray-600 mt-0.5">
                  {license.version} · {license.vendor}
                </p>
                <div className="flex items-center gap-3 mt-2">
                  <StatusBadge status={status} type="license" />
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                    {LicenseTypeLabels[license.licenseType]}
                  </span>
                </div>
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(license.cost)}</p>
              <p className="text-xs text-gray-500 mt-0.5">采购金额</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="p-4 bg-white border border-gray-100 rounded-lg text-center">
              <p className="text-3xl font-bold text-gray-900">{license.purchaseQuantity}</p>
              <p className="text-xs text-gray-500 mt-1">总授权数</p>
            </div>
            <div className="p-4 bg-white border border-gray-100 rounded-lg text-center">
              <p className="text-3xl font-bold text-primary-600">{license.allocatedQuantity}</p>
              <p className="text-xs text-gray-500 mt-1">已分配</p>
            </div>
            <div className="p-4 bg-white border border-gray-100 rounded-lg text-center">
              <p className="text-3xl font-bold text-success-600">{availableQuantity}</p>
              <p className="text-xs text-gray-500 mt-1">可分配</p>
            </div>
          </div>

          <div className="p-4 bg-white border border-gray-100 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">使用率</span>
              <span className={cn(
                'text-sm font-bold',
                usageRate < 0.6 ? 'text-danger-600' : usageRate >= 0.9 ? 'text-success-600' : 'text-primary-600'
              )}>
                {(usageRate * 100).toFixed(1)}%
              </span>
            </div>
            <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
              <div
                className={cn(
                  'h-full rounded-full transition-all duration-500',
                  usageRate < 0.6 ? 'bg-danger-500' : usageRate >= 0.9 ? 'bg-success-500' : 'bg-primary-500'
                )}
                style={{ width: `${Math.min(usageRate * 100, 100)}%` }}
              />
            </div>
            {usageRate < 0.6 && (
              <p className="text-xs text-danger-600 mt-2 flex items-center gap-1">
                <X className="w-3 h-3" />
                使用率低于60%，建议续期时缩减采购
              </p>
            )}
          </div>

          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActiveTab('info')}
              className={cn(
                'px-4 py-2 text-sm font-medium border-b-2 transition-colors -mb-px',
                activeTab === 'info'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              )}
            >
              基本信息
            </button>
            <button
              onClick={() => setActiveTab('allocations')}
              className={cn(
                'px-4 py-2 text-sm font-medium border-b-2 transition-colors -mb-px flex items-center gap-2',
                activeTab === 'allocations'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              )}
            >
              <Users className="w-4 h-4" />
              分配记录
              <span className="px-2 py-0.5 text-xs bg-gray-100 rounded-full">
                {getActiveAllocations().length}
              </span>
            </button>
          </div>

          {activeTab === 'info' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <InfoItem label="采购日期" value={formatDate(license.purchaseDate)} icon={Calendar} />
              <InfoItem
                label="到期日期"
                value={
                  <div>
                    <p>{formatDate(license.expiryDate)}</p>
                    <p className={cn(
                      'text-xs mt-0.5',
                      days < 0 ? 'text-danger-600' : days <= 60 ? 'text-warning-600' : 'text-gray-500'
                    )}>
                      {getDaysLabel(days)}
                    </p>
                  </div>
                }
                icon={Calendar}
              />
              <InfoItem label="采购订单号" value={license.purchaseOrder} icon={FileText} />
              <InfoItem label="单份成本" value={formatCurrency(license.purchaseQuantity > 0 ? license.cost / license.purchaseQuantity : 0)} icon={DollarSign} />
              {license.description && (
                <div className="md:col-span-2">
                  <InfoItem label="备注说明" value={license.description} icon={FileText} />
                </div>
              )}
            </div>
          )}

          {activeTab === 'allocations' && (
            <div className="space-y-4">
              {canManage && availableQuantity > 0 && (
                <button
                  onClick={() => setAllocateDialogOpen(true)}
                  className="w-full p-4 border-2 border-dashed border-gray-200 rounded-lg text-gray-500 hover:border-primary-300 hover:text-primary-600 hover:bg-primary-50 transition-all flex items-center justify-center gap-2"
                >
                  <UserPlus className="w-5 h-5" />
                  分配授权给员工
                </button>
              )}

              {loading ? (
                <div className="py-8 text-center">
                  <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-sm text-gray-500 mt-2">加载分配记录...</p>
                </div>
              ) : getActiveAllocations().length > 0 ? (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-700">当前分配 ({getActiveAllocations().length})</p>
                  {getActiveAllocations().map((allocation) => {
                    const user = getUserById(allocation.userId);
                    const assignedBy = getUserById(allocation.assignedBy);
                    return (
                      <div key={allocation.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
                            <span className="text-sm font-medium text-primary-600">
                              {user?.name.charAt(0)}
                            </span>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">{user?.name}</p>
                            <p className="text-xs text-gray-500">
                              {user?.department} · {user?.role && UserRoleLabels[user.role]}
                            </p>
                            <p className="text-xs text-gray-400 mt-0.5">
                              分配于 {formatDateTime(allocation.assignedAt)}
                              {assignedBy && ` · 由 ${assignedBy.name} 分配`}
                            </p>
                          </div>
                        </div>
                        {canManage && (
                          <button
                            onClick={() => {
                              setAllocationToRevoke(allocation);
                              setRevokeDialogOpen(true);
                            }}
                            className="p-2 text-gray-400 hover:text-danger-600 hover:bg-danger-50 rounded-lg transition-colors"
                            title="回收授权"
                          >
                            <UserMinus className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-8 text-center text-gray-500">
                  <Users className="w-12 h-12 mx-auto text-gray-300 mb-2" />
                  <p>暂无分配记录</p>
                </div>
              )}

              {getRevokedAllocations().length > 0 && (
                <div className="space-y-2 mt-6 pt-6 border-t border-gray-100">
                  <p className="text-sm font-medium text-gray-500">已回收 ({getRevokedAllocations().length})</p>
                  {getRevokedAllocations().map((allocation) => {
                    const user = getUserById(allocation.userId);
                    return (
                      <div key={allocation.id} className="flex items-center gap-3 p-3 bg-gray-50/50 rounded-lg opacity-60">
                        <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
                          <span className="text-sm font-medium text-gray-500">
                            {user?.name.charAt(0)}
                          </span>
                        </div>
                        <div className="flex-1">
                          <p className="text-sm text-gray-600">{user?.name}</p>
                          <p className="text-xs text-gray-400">
                            回收于 {allocation.revokedAt && formatDateTime(allocation.revokedAt)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={allocateDialogOpen}
        onClose={() => { setAllocateDialogOpen(false); setSelectedUser(''); }}
        onConfirm={handleAllocate}
        title="分配授权"
        description={`将为选中的员工分配一个 "${license.productName}" 授权，剩余可用 ${availableQuantity} 个。`}
        confirmText="确认分配"
        variant="info"
        isLoading={actionLoading}
      >
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">选择员工</label>
          <select
            value={selectedUser}
            onChange={(e) => setSelectedUser(e.target.value)}
            className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
          >
            <option value="">请选择要分配的员工</option>
            {availableUsers.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name} - {user.department} ({UserRoleLabels[user.role]})
              </option>
            ))}
          </select>
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        isOpen={revokeDialogOpen}
        onClose={() => { setRevokeDialogOpen(false); setAllocationToRevoke(null); }}
        onConfirm={handleRevoke}
        title="回收授权"
        description={
          allocationToRevoke
            ? `确定要回收 "${getUserById(allocationToRevoke.userId)?.name}" 的 "${license.productName}" 授权吗？`
            : ''
        }
        confirmText="确认回收"
        variant="warning"
      />
    </>
  );
};

export default LicenseDetail;
