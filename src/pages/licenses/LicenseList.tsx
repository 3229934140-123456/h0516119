import React, { useEffect, useState } from 'react';
import {
  Package, Plus, Edit2, Trash2, Eye, RefreshCw,
  Calendar, Upload, FileText, UserPlus
} from 'lucide-react';
import { DataTable, type Column, type Action } from '@/components/DataTable/DataTable';
import { StatusBadge } from '@/components/StatusBadge/StatusBadge';
import LicenseForm from './LicenseForm';
import LicenseDetail from './LicenseDetail';
import BatchImport from './BatchImport';
import RenewForm from './RenewForm';
import { ConfirmDialog } from '@/components/ConfirmDialog/ConfirmDialog';
import { useLicenseStore } from '@/store/useLicenseStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useToast } from '@/store/useToastStore';
import {
  formatDate, getLicenseStatus, getDaysUntilExpiry,
  getDaysLabel
} from '@/utils/dateUtils';
import { LicenseTypeLabels } from '@/services/types';
import type { License } from '@/services/types';
import { cn } from '@/lib/utils';

const LicenseList: React.FC = () => {
  const { licenses, loading, fetchLicenses, createLicense, updateLicense, deleteLicense, renewLicense } = useLicenseStore();
  const { currentUser, hasPermission } = useAuthStore();
  const { showToast } = useToast();

  const [formOpen, setFormOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [renewOpen, setRenewOpen] = useState(false);
  const [selectedLicense, setSelectedLicense] = useState<License | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [licenseToDelete, setLicenseToDelete] = useState<License | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    fetchLicenses();
  }, [fetchLicenses]);

  const handleCreate = async (data: any) => {
    setFormLoading(true);
    try {
      await createLicense(data);
      showToast({ type: 'success', title: '许可证创建成功' });
      setFormOpen(false);
    } catch (error) {
      showToast({ type: 'error', title: error instanceof Error ? error.message : '创建失败' });
    } finally {
      setFormLoading(false);
    }
  };

  const handleUpdate = async (data: any) => {
    if (!selectedLicense) return;
    setFormLoading(true);
    try {
      await updateLicense(selectedLicense.id, data);
      showToast({ type: 'success', title: '许可证更新成功' });
      setFormOpen(false);
      setSelectedLicense(null);
    } catch (error) {
      showToast({ type: 'error', title: error instanceof Error ? error.message : '更新失败' });
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!licenseToDelete) return;
    try {
      await deleteLicense(licenseToDelete.id);
      showToast({ type: 'success', title: '许可证删除成功' });
      setDeleteDialogOpen(false);
      setLicenseToDelete(null);
    } catch (error) {
      showToast({ type: 'error', title: error instanceof Error ? error.message : '删除失败' });
    }
  };

  const handleRenew = async (newExpiryDate: string, newCost?: number) => {
    if (!selectedLicense) return;
    setFormLoading(true);
    try {
      await renewLicense(selectedLicense.id, newExpiryDate, newCost);
      showToast({ type: 'success', title: '许可证续期成功' });
      setRenewOpen(false);
      setSelectedLicense(null);
    } catch (error) {
      showToast({ type: 'error', title: error instanceof Error ? error.message : '续期失败' });
    } finally {
      setFormLoading(false);
    }
  };

  const handleEdit = (license: License) => {
    setSelectedLicense(license);
    setFormOpen(true);
  };

  const handleViewDetail = (license: License) => {
    setSelectedLicense(license);
    setDetailOpen(true);
  };

  const handleDeleteClick = (license: License) => {
    setLicenseToDelete(license);
    setDeleteDialogOpen(true);
  };

  const handleRenewClick = (license: License) => {
    setSelectedLicense(license);
    setRenewOpen(true);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
      minimumFractionDigits: 0,
    }).format(value);
  };

  const columns: Column<License>[] = [
    {
      key: 'productName',
      header: '产品名称',
      sortable: true,
      filterable: true,
      filterOptions: [...new Set(licenses.map(l => ({ label: l.productName, value: l.productName })))],
      cell: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary-50 flex items-center justify-center">
            <Package className="w-5 h-5 text-primary-600" />
          </div>
          <div>
            <p className="font-medium text-gray-900">{row.productName}</p>
            <p className="text-xs text-gray-500">{row.version}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'vendor',
      header: '供应商',
      sortable: true,
      filterable: true,
      filterOptions: [...new Set(licenses.map(l => ({ label: l.vendor, value: l.vendor })))],
      cell: (row) => <span className="text-gray-600">{row.vendor}</span>,
    },
    {
      key: 'licenseType',
      header: '授权方式',
      sortable: true,
      filterable: true,
      filterOptions: [
        { label: '按座位', value: 'per_seat' },
        { label: '按设备', value: 'per_device' },
        { label: '企业授权', value: 'enterprise' },
      ],
      cell: (row) => (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
          {LicenseTypeLabels[row.licenseType]}
        </span>
      ),
    },
    {
      key: 'quantity',
      header: '授权数量',
      sortable: true,
      cell: (row) => {
        const available = row.purchaseQuantity - row.allocatedQuantity;
        const usageRate = row.purchaseQuantity > 0 ? row.allocatedQuantity / row.purchaseQuantity : 0;
        return (
          <div>
            <div className="flex items-center gap-2">
              <span className="font-medium text-gray-900">{row.allocatedQuantity}</span>
              <span className="text-gray-400">/</span>
              <span className="text-gray-600">{row.purchaseQuantity}</span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <div className="w-20 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className={cn(
                    'h-full rounded-full',
                    usageRate < 0.6 ? 'bg-danger-500' : usageRate >= 0.9 ? 'bg-success-500' : 'bg-primary-500'
                  )}
                  style={{ width: `${Math.min(usageRate * 100, 100)}%` }}
                />
              </div>
              <span className="text-xs text-gray-500">
                剩余 {available}
              </span>
            </div>
          </div>
        );
      },
    },
    {
      key: 'cost',
      header: '采购金额',
      sortable: true,
      cell: (row) => (
        <span className="font-medium text-gray-900">{formatCurrency(row.cost)}</span>
      ),
    },
    {
      key: 'expiryDate',
      header: '到期日期',
      sortable: true,
      cell: (row) => {
        const status = getLicenseStatus(row.expiryDate);
        const days = getDaysUntilExpiry(row.expiryDate);
        return (
          <div>
            <StatusBadge status={status} type="license" />
            <p className="text-xs text-gray-500 mt-1">
              {formatDate(row.expiryDate)} · {getDaysLabel(days)}
            </p>
          </div>
        );
      },
    },
    {
      key: 'status',
      header: '状态',
      sortable: true,
      filterable: true,
      filterOptions: [
        { label: '正常', value: 'active' },
        { label: '即将到期', value: 'expiring_soon' },
        { label: '已过期', value: 'expired' },
      ],
      accessorFn: (row) => getLicenseStatus(row.expiryDate),
      cell: (row) => {
        const status = getLicenseStatus(row.expiryDate);
        return <StatusBadge status={status} type="license" />;
      },
    },
  ];

  const actions: Action<License>[] = [
    {
      key: 'view',
      label: '查看详情',
      icon: <Eye className="w-4 h-4" />,
      onClick: handleViewDetail,
    },
    {
      key: 'renew',
      label: '续期',
      icon: <Calendar className="w-4 h-4" />,
      onClick: handleRenewClick,
      hidden: () => !hasPermission(['admin', 'manager']),
    },
    {
      key: 'edit',
      label: '编辑',
      icon: <Edit2 className="w-4 h-4" />,
      onClick: handleEdit,
      hidden: () => !hasPermission(['admin', 'manager']),
    },
    {
      key: 'delete',
      label: '删除',
      icon: <Trash2 className="w-4 h-4" />,
      onClick: handleDeleteClick,
      danger: true,
      hidden: () => !hasPermission(['admin']),
    },
  ];

  const canManage = hasPermission(['admin', 'manager']);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
            <Package className="w-8 h-8 text-primary-600" />
            许可证管理
          </h1>
          <p className="mt-1 text-gray-500">管理公司所有软件许可证的信息和授权分配</p>
        </div>
        <div className="flex items-center gap-3">
          {canManage && (
            <>
              <button
                onClick={() => setImportOpen(true)}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <Upload className="w-4 h-4" />
                批量导入
              </button>
              <button
                onClick={() => { setSelectedLicense(null); setFormOpen(true); }}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors shadow-sm"
              >
                <Plus className="w-4 h-4" />
                新建许可证
              </button>
            </>
          )}
          <button
            onClick={() => fetchLicenses()}
            className="p-2 text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            title="刷新数据"
          >
            <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary-50 rounded-lg">
              <Package className="w-5 h-5 text-primary-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{licenses.length}</p>
              <p className="text-xs text-gray-500">许可证总数</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-success-50 rounded-lg">
              <FileText className="w-5 h-5 text-success-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {licenses.filter(l => getLicenseStatus(l.expiryDate) === 'active').length}
              </p>
              <p className="text-xs text-gray-500">正常有效</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-warning-50 rounded-lg">
              <Calendar className="w-5 h-5 text-warning-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {licenses.filter(l => getLicenseStatus(l.expiryDate) === 'expiring_soon').length}
              </p>
              <p className="text-xs text-gray-500">即将到期</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-danger-50 rounded-lg">
              <UserPlus className="w-5 h-5 text-danger-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {licenses.filter(l => {
                  const usageRate = l.purchaseQuantity > 0 ? l.allocatedQuantity / l.purchaseQuantity : 0;
                  return usageRate < 0.6;
                }).length}
              </p>
              <p className="text-xs text-gray-500">使用率过低</p>
            </div>
          </div>
        </div>
      </div>

      <DataTable<License>
        data={licenses}
        columns={columns}
        actions={actions}
        loading={loading}
        rowKey="id"
        onRowClick={handleViewDetail}
        emptyTitle="暂无许可证"
        emptyDescription="点击右上角按钮添加第一个许可证"
        emptyAction={canManage ? {
          label: '新建许可证',
          onClick: () => { setSelectedLicense(null); setFormOpen(true); }
        } : undefined}
        pageSize={10}
      />

      <LicenseForm
        isOpen={formOpen}
        onClose={() => { setFormOpen(false); setSelectedLicense(null); }}
        onSubmit={selectedLicense ? handleUpdate : handleCreate}
        initialData={selectedLicense}
        isLoading={formLoading}
      />

      {selectedLicense && (
        <LicenseDetail
          isOpen={detailOpen}
          onClose={() => { setDetailOpen(false); setSelectedLicense(null); }}
          license={selectedLicense}
          onEdit={() => { setDetailOpen(false); setFormOpen(true); }}
          onRenew={() => { setDetailOpen(false); setRenewOpen(true); }}
        />
      )}

      {canManage && (
        <BatchImport
          isOpen={importOpen}
          onClose={() => setImportOpen(false)}
        />
      )}

      {selectedLicense && (
        <RenewForm
          isOpen={renewOpen}
          onClose={() => { setRenewOpen(false); setSelectedLicense(null); }}
          onSubmit={handleRenew}
          license={selectedLicense}
          isLoading={formLoading}
        />
      )}

      <ConfirmDialog
        isOpen={deleteDialogOpen}
        onClose={() => { setDeleteDialogOpen(false); setLicenseToDelete(null); }}
        onConfirm={handleDelete}
        title="确认删除"
        description={
          licenseToDelete
            ? `确定要删除许可证 "${licenseToDelete.productName} ${licenseToDelete.version}" 吗？此操作不可撤销。`
            : ''
        }
        confirmText="删除"
        variant="danger"
      />
    </div>
  );
};

export default LicenseList;
