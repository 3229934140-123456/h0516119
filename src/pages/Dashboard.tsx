import React, { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend
} from 'recharts';
import {
  LayoutDashboard, Package, AlertTriangle, DollarSign,
  Clock, TrendingDown, ChevronRight, RefreshCw
} from 'lucide-react';
import { analyticsService } from '@/services/analyticsService';
import { StatusBadge } from '@/components/StatusBadge/StatusBadge';
import { LoadingSpinner } from '@/components/Loading/LoadingSpinner';
import { EmptyState } from '@/components/EmptyState/EmptyState';
import { formatDate, getDaysLabel, getDaysUntilExpiry } from '@/utils/dateUtils';
import { cn } from '@/lib/utils';
import type { License, UsageStats } from '@/services/types';
import { LicenseTypeLabels } from '@/services/types';

const COLORS = ['#1e3a5f', '#2d5a87', '#3d7ab5', '#4d9ae3', '#5ab0ff'];

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ElementType;
  color: string;
  subValue?: string;
  trend?: { value: number; isUp: boolean };
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon: Icon, color, subValue, trend }) => (
  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-300">
    <div className="flex items-start justify-between">
      <div className="flex-1">
        <p className="text-sm text-gray-500 font-medium">{title}</p>
        <p className="mt-2 text-3xl font-bold text-gray-900">{value}</p>
        {subValue && <p className="mt-1 text-sm text-gray-400">{subValue}</p>}
        {trend && (
          <p className={cn(
            'mt-2 text-sm font-medium flex items-center gap-1',
            trend.isUp ? 'text-success-600' : 'text-danger-600'
          )}>
            {trend.isUp ? '↑' : '↓'} {Math.abs(trend.value)}%
            <span className="text-gray-400 font-normal">较上月</span>
          </p>
        )}
      </div>
      <div className={cn(
        'p-3 rounded-xl',
        color
      )}>
        <Icon className="w-6 h-6 text-white" />
      </div>
    </div>
  </div>
);

const Dashboard: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalLicenses: 0,
    expiringSoon: 0,
    totalValue: 0,
    pendingApplications: 0,
    idleCount: 0,
  });
  const [usageStats, setUsageStats] = useState<UsageStats[]>([]);
  const [expiringLicenses, setExpiringLicenses] = useState<License[]>([]);
  const [costData, setCostData] = useState<any>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [statsData, usageData, expiringData, costDataResult] = await Promise.all([
        analyticsService.getDashboardStats(),
        analyticsService.getUsageStats(),
        analyticsService.getExpiringLicenses(60),
        analyticsService.getCostAnalytics(),
      ]);
      setStats(statsData);
      setUsageStats(usageData.slice(0, 5));
      setExpiringLicenses(expiringData.slice(0, 6));
      setCostData(costDataResult);
    } catch (error) {
      console.error('加载仪表盘数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
      minimumFractionDigits: 0,
    }).format(value);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <LoadingSpinner size="lg" text="加载中..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
            <LayoutDashboard className="w-8 h-8 text-primary-600" />
            仪表盘
          </h1>
          <p className="mt-1 text-gray-500">软件许可证管理概览</p>
        </div>
        <button
          onClick={loadData}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          刷新数据
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          title="许可证总数"
          value={stats.totalLicenses}
          icon={Package}
          color="bg-primary-600"
          subValue="款软件"
        />
        <StatCard
          title="即将到期"
          value={stats.expiringSoon}
          icon={AlertTriangle}
          color="bg-warning-500"
          subValue="60天内到期"
        />
        <StatCard
          title="总采购价值"
          value={formatCurrency(stats.totalValue)}
          icon={DollarSign}
          color="bg-success-600"
          subValue="累计投入"
        />
        <StatCard
          title="待审批申请"
          value={stats.pendingApplications}
          icon={Clock}
          color="bg-primary-500"
          subValue="等待处理"
        />
        <StatCard
          title="闲置授权"
          value={stats.idleCount}
          icon={TrendingDown}
          color="bg-danger-500"
          subValue="使用率<60%"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-900">使用率排行榜</h2>
            <span className="text-sm text-gray-500">Top 5</span>
          </div>
          {usageStats.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={usageStats} layout="vertical" margin={{ left: 20, right: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f0f0f0" />
                  <XAxis type="number" domain={[0, 1]} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} />
                  <YAxis type="category" dataKey="productName" width={120} tick={{ fontSize: 12 }} />
                  <Tooltip
                    formatter={(value: number) => [`${(value * 100).toFixed(1)}%`, '使用率']}
                    contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }}
                  />
                  <Bar
                    dataKey="usageRate"
                    radius={[0, 4, 4, 0]}
                    barSize={24}
                  >
                    {usageStats.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.isIdle ? '#ef4444' : entry.usageRate >= 0.9 ? '#10b981' : '#1e3a5f'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState variant="empty" title="暂无数据" description="还没有许可证使用数据" />
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">供应商占比</h2>
          {costData?.byVendor?.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={costData.byVendor.slice(0, 5)}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="cost"
                    nameKey="vendor"
                  >
                    {costData.byVendor.slice(0, 5).map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-2 space-y-1">
                {costData.byVendor.slice(0, 4).map((item: any, index: number) => (
                  <div key={index} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: COLORS[index % COLORS.length] }}
                      />
                      <span className="text-gray-600">{item.vendor}</span>
                    </div>
                    <span className="text-gray-900 font-medium">{formatCurrency(item.cost)}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <EmptyState variant="empty" title="暂无数据" description="还没有成本数据" />
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-900">月度采购趋势</h2>
            <span className="text-sm text-gray-500">近12个月</span>
          </div>
          {costData?.monthlyTrend?.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={costData.monthlyTrend} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tickFormatter={(v) => `${(v / 10000).toFixed(0)}万`} tick={{ fontSize: 12 }} />
                  <Tooltip
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="cost"
                    name="采购金额"
                    stroke="#1e3a5f"
                    strokeWidth={2}
                    dot={{ fill: '#1e3a5f', strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState variant="empty" title="暂无数据" description="还没有采购趋势数据" />
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-900">即将到期</h2>
            <span className="text-xs px-2 py-1 bg-warning-50 text-warning-600 rounded-full">
              60天内
            </span>
          </div>
          {expiringLicenses.length > 0 ? (
            <div className="space-y-3">
              {expiringLicenses.map((license) => {
                const days = getDaysUntilExpiry(license.expiryDate);
                return (
                  <div
                    key={license.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer group"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {license.productName} {license.version}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {LicenseTypeLabels[license.licenseType]} · {license.vendor}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 ml-4">
                      <span className={cn(
                        'text-xs font-medium px-2 py-1 rounded-full',
                        days <= 7 ? 'bg-danger-50 text-danger-600' :
                        days <= 30 ? 'bg-warning-50 text-warning-600' :
                        'bg-primary-50 text-primary-600'
                      )}>
                        {getDaysLabel(days)}
                      </span>
                      <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-gray-600 transition-colors" />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState variant="empty" title="暂无到期" description="60天内没有即将到期的许可证" />
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900">授权使用详情</h2>
          <span className="text-sm text-gray-500">按使用率排序</span>
        </div>
        {usageStats.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    软件产品
                  </th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    供应商
                  </th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    授权方式
                  </th>
                  <th className="text-center py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    总购买
                  </th>
                  <th className="text-center py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    已分配
                  </th>
                  <th className="text-center py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    使用率
                  </th>
                  <th className="text-center py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    状态
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {usageStats.map((stat) => (
                  <tr key={stat.licenseId} className="hover:bg-gray-50 transition-colors">
                    <td className="py-4 px-4">
                      <span className="text-sm font-medium text-gray-900">{stat.productName}</span>
                    </td>
                    <td className="py-4 px-4">
                      <span className="text-sm text-gray-600">{stat.vendor}</span>
                    </td>
                    <td className="py-4 px-4">
                      <span className="text-sm text-gray-600">{LicenseTypeLabels[stat.licenseType]}</span>
                    </td>
                    <td className="py-4 px-4 text-center">
                      <span className="text-sm font-medium text-gray-900">{stat.purchaseQuantity}</span>
                    </td>
                    <td className="py-4 px-4 text-center">
                      <span className="text-sm font-medium text-gray-900">{stat.allocatedQuantity}</span>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className={cn(
                              'h-full rounded-full transition-all duration-500',
                              stat.isIdle ? 'bg-danger-500' : stat.usageRate >= 0.9 ? 'bg-success-500' : 'bg-primary-500'
                            )}
                            style={{ width: `${Math.min(stat.usageRate * 100, 100)}%` }}
                          />
                        </div>
                        <span className={cn(
                          'text-sm font-medium',
                          stat.isIdle ? 'text-danger-600' : stat.usageRate >= 0.9 ? 'text-success-600' : 'text-primary-600'
                        )}>
                          {(stat.usageRate * 100).toFixed(1)}%
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-center">
                      {stat.isIdle ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-danger-50 text-danger-600 rounded-full">
                          <TrendingDown className="w-3 h-3" />
                          闲置
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-success-50 text-success-600 rounded-full">
                          正常
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState variant="empty" title="暂无数据" description="还没有许可证数据" />
        )}
      </div>
    </div>
  );
};

export default Dashboard;
