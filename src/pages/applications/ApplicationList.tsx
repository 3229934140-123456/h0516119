import React, { useEffect, useState } from 'react';
import {
  FileText, Plus, Eye, CheckCircle, XCircle, Clock,
  RefreshCw, User as UserIcon, Package, Calendar, MessageSquare
} from 'lucide-react';
import { DataTable, type Column, type Action } from '@/components/DataTable/DataTable';
import { StatusBadge } from '@/components/StatusBadge/StatusBadge';
import ApplicationForm from './ApplicationForm';
import ReviewForm from './ReviewForm';
import { Modal } from '@/components/Modal/Modal';
import { useApplicationStore } from '@/store/useApplicationStore';
import { useLicenseStore } from '@/store/useLicenseStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useToast } from '@/store/useToastStore';
import { formatDateTime } from '@/utils/dateUtils';
import {
  LicenseTypeLabels, ApplicationStatusLabels, UserRoleLabels
} from '@/services/types';
import type { Application, License, User } from '@/services/types';
import { cn } from '@/lib/utils';

const ApplicationList: React.FC = () => {
  const { applications, loading, fetchApplications, submitApplication, reviewApplication, fetchPendingCount } = useApplicationStore();
  const { licenses, fetchLicenses } = useLicenseStore();
  const { currentUser, hasPermission, users } = useAuthStore();
  const { showToast } = useToast();

  const [formOpen, setFormOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState<Application | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  const canReview = hasPermission(['admin', 'manager']);
  const canSubmit = hasPermission(['admin', 'manager', 'employee']);

  useEffect(() => {
    loadData();
  }, [fetchApplications, fetchLicenses, currentUser]);

  const loadData = async () => {
    const filters = currentUser?.role === 'employee' ? { userId: currentUser.id } : undefined;
    await Promise.all([
      fetchApplications(filters),
      fetchLicenses(),
      fetchPendingCount(),
    ]);
  };

  const handleSubmit = async (data: any) => {
    if (!currentUser) return;
    setFormLoading(true);
    try {
      await submitApplication({
        ...data,
        userId: currentUser.id,
      });
      showToast({ type: 'success', title: '申请提交成功，等待审批' });
      setFormOpen(false);
    } catch (error) {
      showToast({ type: 'error', title: error instanceof Error ? error.message : '提交失败' });
    } finally {
      setFormLoading(false);
    }
  };

  const handleReview = async (status: 'approved' | 'rejected', comment: string) => {
    if (!selectedApplication || !currentUser) return;
    setFormLoading(true);
    try {
      await reviewApplication(selectedApplication.id, status, comment, currentUser.id);
      showToast({
        type: status === 'approved' ? 'success' : 'warning',
        title: status === 'approved' ? '申请已通过，授权已分配' : '申请已拒绝',
      });
      setReviewOpen(false);
      setSelectedApplication(null);
    } catch (error) {
      showToast({ type: 'error', title: error instanceof Error ? error.message : '审批失败' });
    } finally {
      setFormLoading(false);
    }
  };

  const handleViewDetail = (application: Application) => {
    setSelectedApplication(application);
    setDetailOpen(true);
  };

  const handleReviewClick = (application: Application) => {
    setSelectedApplication(application);
    setReviewOpen(true);
  };

  const getLicenseById = (id: string): License | undefined => licenses.find(l => l.id === id);
  const getUserById = (id: string): User | undefined => users.find(u => u.id === id);

  const columns: Column<Application>[] = [
    {
      key: 'user',
      header: '申请人',
      sortable: true,
      cell: (row) => {
        const user = getUserById(row.userId);
        return (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-primary-100 flex items-center justify-center">
              <span className="text-sm font-medium text-primary-600">
                {user?.name.charAt(0)}
              </span>
            </div>
            <div>
              <p className="font-medium text-gray-900">{user?.name}</p>
              <p className="text-xs text-gray-500">{user?.department}</p>
            </div>
          </div>
        );
      },
    },
    {
      key: 'license',
      header: '申请软件',
      sortable: true,
      cell: (row) => {
        const license = getLicenseById(row.licenseId);
        return (
          <div>
            <p className="font-medium text-gray-900">{license?.productName}</p>
            <p className="text-xs text-gray-500">
              {license?.version} · {license && LicenseTypeLabels[license.licenseType]}
            </p>
          </div>
        );
      },
    },
    {
      key: 'reason',
      header: '申请理由',
      cell: (row) => (
        <p className="text-sm text-gray-600 max-w-xs truncate" title={row.reason}>
          {row.reason}
        </p>
      ),
    },
    {
      key: 'submittedAt',
      header: '申请时间',
      sortable: true,
      cell: (row) => (
        <div>
          <p className="text-sm text-gray-900">{formatDateTime(row.submittedAt)}</p>
          {row.reviewedAt && (
            <p className="text-xs text-gray-500">
              处理于 {formatDateTime(row.reviewedAt)}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'reviewer',
      header: '审批人',
      cell: (row) => {
        if (!row.reviewedBy) return <span className="text-gray-400">-</span>;
        const reviewer = getUserById(row.reviewedBy);
        return (
          <span className="text-sm text-gray-600">{reviewer?.name}</span>
        );
      },
    },
    {
      key: 'status',
      header: '状态',
      sortable: true,
      filterable: true,
      filterOptions: [
        { label: '待审批', value: 'pending' },
        { label: '已通过', value: 'approved' },
        { label: '已拒绝', value: 'rejected' },
      ],
      cell: (row) => (
        <div>
          <StatusBadge status={row.status} type="application" />
          {row.reviewComment && (
            <p className="text-xs text-gray-500 mt-1 max-w-xs truncate" title={row.reviewComment}>
              {row.reviewComment}
            </p>
          )}
        </div>
      ),
    },
  ];

  const actions: Action<Application>[] = [
    {
      key: 'view',
      label: '查看详情',
      icon: <Eye className="w-4 h-4" />,
      onClick: handleViewDetail,
    },
    {
      key: 'approve',
      label: '通过',
      icon: <CheckCircle className="w-4 h-4" />,
      onClick: handleReviewClick,
      hidden: (row) => !canReview || row.status !== 'pending',
    },
    {
      key: 'reject',
      label: '拒绝',
      icon: <XCircle className="w-4 h-4" />,
      onClick: handleReviewClick,
      hidden: (row) => !canReview || row.status !== 'pending',
    },
  ];

  const pendingCount = applications.filter(a => a.status === 'pending').length;
  const approvedCount = applications.filter(a => a.status === 'approved').length;
  const rejectedCount = applications.filter(a => a.status === 'rejected').length;

  const selectedLicense = selectedApplication ? getLicenseById(selectedApplication.licenseId) : undefined;
  const selectedUser = selectedApplication ? getUserById(selectedApplication.userId) : undefined;
  const selectedReviewer = selectedApplication?.reviewedBy ? getUserById(selectedApplication.reviewedBy) : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
            <FileText className="w-8 h-8 text-primary-600" />
            授权申请
          </h1>
          <p className="mt-1 text-gray-500">
            {currentUser?.role === 'employee'
              ? '查看和提交软件授权申请'
              : '管理所有员工的软件授权申请'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {canSubmit && (
            <button
              onClick={() => setFormOpen(true)}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              提交申请
            </button>
          )}
          <button
            onClick={loadData}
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
              <FileText className="w-5 h-5 text-primary-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{applications.length}</p>
              <p className="text-xs text-gray-500">申请总数</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-warning-50 rounded-lg">
              <Clock className="w-5 h-5 text-warning-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{pendingCount}</p>
              <p className="text-xs text-gray-500">待审批</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-success-50 rounded-lg">
              <CheckCircle className="w-5 h-5 text-success-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{approvedCount}</p>
              <p className="text-xs text-gray-500">已通过</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-danger-50 rounded-lg">
              <XCircle className="w-5 h-5 text-danger-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{rejectedCount}</p>
              <p className="text-xs text-gray-500">已拒绝</p>
            </div>
          </div>
        </div>
      </div>

      <DataTable<Application>
        data={applications}
        columns={columns}
        actions={actions}
        loading={loading}
        rowKey="id"
        onRowClick={handleViewDetail}
        emptyTitle="暂无申请记录"
        emptyDescription={
          currentUser?.role === 'employee'
            ? '点击右上角按钮提交您的第一个申请'
            : '还没有员工提交授权申请'
        }
        emptyAction={canSubmit ? {
          label: '提交申请',
          onClick: () => setFormOpen(true)
        } : undefined}
        pageSize={10}
      />

      <ApplicationForm
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSubmit}
        isLoading={formLoading}
      />

      {selectedApplication && (
        <ReviewForm
          isOpen={reviewOpen}
          onClose={() => { setReviewOpen(false); setSelectedApplication(null); }}
          onSubmit={handleReview}
          application={selectedApplication}
          license={selectedLicense}
          user={selectedUser}
          isLoading={formLoading}
        />
      )}

      <Modal
        isOpen={detailOpen}
        onClose={() => { setDetailOpen(false); setSelectedApplication(null); }}
        title="申请详情"
        size="lg"
        footer={
          selectedApplication?.status === 'pending' && canReview ? (
            <>
              <button
                onClick={() => { setDetailOpen(false); }}
                className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                关闭
              </button>
              <button
                onClick={() => { setDetailOpen(false); setReviewOpen(true); }}
                className="px-4 py-2.5 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-2"
              >
                <CheckCircle className="w-4 h-4" />
                去审批
              </button>
            </>
          ) : (
            <button
              onClick={() => { setDetailOpen(false); setSelectedApplication(null); }}
              className="px-4 py-2.5 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors"
            >
              关闭
            </button>
          )
        }
      >
        {selectedApplication && (
          <div className="space-y-6">
            <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
              <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center">
                <span className="text-lg font-bold text-primary-600">
                  {selectedUser?.name.charAt(0)}
                </span>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <p className="font-medium text-gray-900">{selectedUser?.name}</p>
                  <StatusBadge status={selectedApplication.status} type="application" />
                </div>
                <p className="text-sm text-gray-500 mt-0.5">
                  {selectedUser?.department} · {selectedUser?.role && UserRoleLabels[selectedUser.role]}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-500">申请时间</p>
                <p className="text-sm font-medium text-gray-900">
                  {formatDateTime(selectedApplication.submittedAt)}
                </p>
              </div>
            </div>

            {selectedLicense && (
              <div className="p-4 border border-gray-200 rounded-lg">
                <h4 className="text-sm font-medium text-gray-900 mb-3 flex items-center gap-2">
                  <Package className="w-4 h-4" />
                  申请的软件
                </h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">软件名称：</span>
                    <span className="text-gray-900 font-medium">{selectedLicense.productName}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">版本：</span>
                    <span className="text-gray-900">{selectedLicense.version}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">供应商：</span>
                    <span className="text-gray-900">{selectedLicense.vendor}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">授权方式：</span>
                    <span className="text-gray-900">{LicenseTypeLabels[selectedLicense.licenseType]}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">可用授权：</span>
                    <span className="text-success-600 font-medium">
                      {selectedLicense.purchaseQuantity - selectedLicense.allocatedQuantity} 个
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">到期日期：</span>
                    <span className="text-gray-900">{selectedLicense.expiryDate}</span>
                  </div>
                </div>
              </div>
            )}

            <div className="p-4 bg-gray-50 rounded-lg">
              <h4 className="text-sm font-medium text-gray-900 mb-2 flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                申请理由
              </h4>
              <p className="text-sm text-gray-700 leading-relaxed">
                {selectedApplication.reason || '（未填写申请理由）'}
              </p>
            </div>

            {selectedApplication.status !== 'pending' && (
              <div className={cn(
                'p-4 rounded-lg border',
                selectedApplication.status === 'approved'
                  ? 'bg-success-50 border-success-100'
                  : 'bg-danger-50 border-danger-100'
              )}>
                <h4 className={cn(
                  'text-sm font-medium mb-2 flex items-center gap-2',
                  selectedApplication.status === 'approved'
                    ? 'text-success-900'
                    : 'text-danger-900'
                )}>
                  {selectedApplication.status === 'approved' ? (
                    <CheckCircle className="w-4 h-4" />
                  ) : (
                    <XCircle className="w-4 h-4" />
                  )}
                  审批结果
                </h4>
                <div className="space-y-1 text-sm">
                  <div>
                    <span className={cn(
                      selectedApplication.status === 'approved'
                        ? 'text-success-700'
                        : 'text-danger-700'
                    )}>
                      结果：{ApplicationStatusLabels[selectedApplication.status]}
                    </span>
                  </div>
                  {selectedReviewer && (
                    <div>
                      <span className="text-gray-600">审批人：</span>
                      <span className="text-gray-900">{selectedReviewer.name}</span>
                    </div>
                  )}
                  {selectedApplication.reviewedAt && (
                    <div>
                      <span className="text-gray-600">审批时间：</span>
                      <span className="text-gray-900">{formatDateTime(selectedApplication.reviewedAt)}</span>
                    </div>
                  )}
                  {selectedApplication.reviewComment && (
                    <div>
                      <span className="text-gray-600">审批意见：</span>
                      <span className="text-gray-900">{selectedApplication.reviewComment}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ApplicationList;
