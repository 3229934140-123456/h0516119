import React, { useEffect, useState, useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line,
  Area, AreaChart, RadarChart, PolarGrid, PolarAngleAxis,
  PolarRadiusAxis, Radar
} from 'recharts';
import {
  TrendingUp, DollarSign, Users, Package, AlertTriangle,
  BarChart3, PieChart as PieChartIcon, Calendar, RefreshCw,
  Download, Filter, ChevronDown, Clock
} from 'lucide-react';
import { useLicenseStore } from '@/store/useLicenseStore';
import { analyticsService } from '@/services/analyticsService';
import {
  getDaysUntilExpiry, getDaysLabel, formatDate,
  getLicenseStatus, formatCurrency as formatCurrencyUtil
} from '@/utils/dateUtils';
import { LicenseTypeLabels, LicenseStatusLabels } from '@/services/types';
import type { License, UsageStats } from '@/services/types';
import { cn } from '@/lib/utils';

const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#f97316', '#ec4899'];

const Analytics: React.FC = () => {
  const { licenses, fetchLicenses, loading } = useLicenseStore();
  const [timeRange, setTimeRange] = useState<'30' | '90' | '180' | '365'>('90');
  const [activeTab, setActiveTab] = useState<'usage' | 'cost' | 'vendor' | 'expiry'>('usage');
  const [usageStats, setUsageStats] = useState<UsageStats[]>([]);
  const [costData, setCostData] = useState<any[] | null>(null);
  const [vendorData, setVendorData] = useState<any[]>([]);
  const [monthlyTrend, setMonthlyTrend] = useState<any[]>([]);
  const [idleLicenses, setIdleLicenses] = useState<License[]>([]);

  useEffect(() => {
    fetchLicenses();
  }, [fetchLicenses]);

  useEffect(() => {
    if (licenses.length > 0) {
      loadAnalyticsData();
    }
  }, [licenses, timeRange]);

  const loadAnalyticsData = async () => {
    try {
      const [usage, cost, vendor, trend] = await Promise.all([
        analyticsService.getUsageStats(),
        analyticsService.getCostAnalytics(),
        Promise.resolve(getVendorDistribution()),
        Promise.resolve(getMonthlyTrend())
      ]);
      setUsageStats(usage);
      setCostData([cost]);
      setVendorData(vendor);
      setMonthlyTrend(trend);

      const idle = licenses.filter(l => {
        const rate = l.purchaseQuantity > 0 ? l.allocatedQuantity / l.purchaseQuantity : 0;
        return rate < 0.6;
      }).sort((a, b) => {
        const rateA = a.purchaseQuantity > 0 ? a.allocatedQuantity / a.purchaseQuantity : 0;
        const rateB = b.purchaseQuantity > 0 ? b.allocatedQuantity / b.purchaseQuantity : 0;
        return rateA - rateB;
      });
      setIdleLicenses(idle);
    } catch (error) {
      console.error('加载统计数据失败:', error);
    }
  };

  const getVendorDistribution = () => {
    const vendorMap = new Map<string, { count: number; cost: number; licenses: number }>();
    licenses.forEach(l => {
      const existing = vendorMap.get(l.vendor) || { count: 0, cost: 0, licenses: 0 };
      vendorMap.set(l.vendor, {
        count: existing.count + 1,
        cost: existing.cost + l.cost,
        licenses: existing.licenses + l.purchaseQuantity
      });
    });
    return Array.from(vendorMap.entries()).map(([name, data]) => ({
      name,
      ...data,
      value: data.count
    })).sort((a, b) => b.cost - a.cost);
  };

  const getMonthlyTrend = () => {
    const months: any[] = [];
    const now = new Date();
    for (let i = 11; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const monthLicenses = licenses.filter(l => {
        const purchaseDate = new Date(l.purchaseDate);
        return purchaseDate.getFullYear() === date.getFullYear() &&
          purchaseDate.getMonth() === date.getMonth();
      });
      const totalCost = monthLicenses.reduce((sum, l) => sum + l.cost, 0);
      const totalLicenses = monthLicenses.reduce((sum, l) => sum + l.purchaseQuantity, 0);
      months.push({
        month: `${date.getFullYear()}年${date.getMonth() + 1}月`,
        monthStr,
        采购金额: totalCost,
        授权数量: totalLicenses,
        许可证数: monthLicenses.length
      });
    }
    return months;
  };

  const formatCurrency = (value: number) => formatCurrencyUtil(value);

  const usageChartData = useMemo(() => {
    return usageStats
      .slice()
      .sort((a, b) => b.usageRate - a.usageRate)
      .slice(0, 10)
      .map(s => ({
        ...s,
        使用率: parseFloat((s.usageRate * 100).toFixed(1)),
        已分配: s.allocated,
        总购买: s.total,
        闲置: s.total - s.allocated
      }));
  }, [usageStats]);

  const typeDistribution = useMemo(() => {
    const types = new Map<string, number>();
    licenses.forEach(l => {
      const label = LicenseTypeLabels[l.licenseType];
      types.set(label, (types.get(label) || 0) + 1);
    });
    return Array.from(types.entries()).map(([name, value]) => ({ name, value }));
  }, [licenses]);

  const statusDistribution = useMemo(() => {
    const statuses = new Map<string, number>();
    licenses.forEach(l => {
      const status = getLicenseStatus(l.expiryDate);
      const label = LicenseStatusLabels[status];
      statuses.set(label, (statuses.get(label) || 0) + 1);
    });
    return Array.from(statuses.entries()).map(([name, value]) => ({ name, value }));
  }, [licenses]);

  const expiringByMonth = useMemo(() => {
    const months = new Map<string, number>();
    licenses.forEach(l => {
      const expiry = new Date(l.expiryDate);
      const key = `${expiry.getFullYear()}-${String(expiry.getMonth() + 1).padStart(2, '0')}`;
      months.set(key, (months.get(key) || 0) + 1);
    });
    return Array.from(months.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(0, 12)
      .map(([month, count]) => ({
        month: month.replace('-', '年') + '月',
        到期数量: count
      }));
  }, [licenses]);

  const totalCost = useMemo(() => licenses.reduce((sum, l) => sum + l.cost, 0), [licenses]);
  const totalLicenses = useMemo(() => licenses.reduce((sum, l) => sum + l.purchaseQuantity, 0), [licenses]);
  const totalAllocated = useMemo(() => licenses.reduce((sum, l) => sum + l.allocatedQuantity, 0), [licenses]);
  const overallUsageRate = useMemo(() => {
    return totalLicenses > 0 ? (totalAllocated / totalLicenses) * 100 : 0;
  }, [totalAllocated, totalLicenses]);
  const potentialSavings = useMemo(() => {
    return idleLicenses.reduce((sum, l) => {
      const idleCount = l.purchaseQuantity - l.allocatedQuantity;
      const unitCost = l.purchaseQuantity > 0 ? l.cost / l.purchaseQuantity : 0;
      return sum + idleCount * unitCost;
    }, 0);
  }, [idleLicenses]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3">
          <p className="font-semibold text-gray-900 mb-2">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              {entry.name}: {entry.name === '采购金额' ? formatCurrency(entry.value) : entry.value}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  const tabs = [
    { id: 'usage', label: '使用率分析', icon: TrendingUp },
    { id: 'cost', label: '成本分析', icon: DollarSign },
    { id: 'vendor', label: '供应商分析', icon: Package },
    { id: 'expiry', label: '到期趋势', icon: Calendar },
  ] as const;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
            <BarChart3 className="w-8 h-8 text-primary-600" />
            统计分析
          </h1>
          <p className="mt-1 text-gray-500">全面分析软件许可证的使用情况、成本效益和到期趋势</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value as typeof timeRange)}
              className="appearance-none pl-4 pr-10 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="30">最近30天</option>
              <option value="90">最近90天</option>
              <option value="180">最近180天</option>
              <option value="365">最近一年</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          </div>
          <button
            onClick={loadAnalyticsData}
            className="p-2 text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            title="刷新数据"
          >
            <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
          </button>
          <button className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-2">
            <Download className="w-4 h-4" />
            导出报告
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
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
              <Users className="w-5 h-5 text-success-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{totalLicenses}</p>
              <p className="text-xs text-gray-500">总授权数量</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-50 rounded-lg">
              <TrendingUp className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{overallUsageRate.toFixed(1)}%</p>
              <p className="text-xs text-gray-500">整体使用率</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-50 rounded-lg">
              <DollarSign className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalCost)}</p>
              <p className="text-xs text-gray-500">总采购成本</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-warning-50 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-warning-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{idleLicenses.length}</p>
              <p className="text-xs text-gray-500">闲置许可证</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-danger-50 rounded-lg">
              <DollarSign className="w-5 h-5 text-danger-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(potentialSavings)}</p>
              <p className="text-xs text-gray-500">可节约成本</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="border-b border-gray-100">
          <nav className="flex -mb-px">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors',
                  activeTab === tab.id
                    ? 'border-primary-500 text-primary-600 bg-primary-50/30'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                )}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {activeTab === 'usage' && (
            <div className="space-y-8">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">软件使用率排行 TOP 10</h3>
                <div className="h-96">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={usageChartData} layout="vertical" margin={{ left: 120, right: 30 }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" domain={[0, 100]} unit="%" />
                      <YAxis type="category" dataKey="productName" width={110} />
                      <Tooltip
                        formatter={(value: number, name: string) => [
                          name === '使用率' ? `${value}%` : value,
                          name
                        ]}
                      />
                      <Legend />
                      <Bar dataKey="已分配" stackId="a" fill="#10b981" radius={[0, 0, 0, 4]} />
                      <Bar dataKey="闲置" stackId="a" fill="#f59e0b" radius={[0, 4, 4, 0]} />
                      <Bar dataKey="使用率" fill="#2563eb" barSize={6} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">授权方式分布</h3>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={typeDistribution}
                          cx="50%"
                          cy="50%"
                          outerRadius={100}
                          fill="#8884d8"
                          dataKey="value"
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        >
                          {typeDistribution.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">许可证状态分布</h3>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={statusDistribution}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          fill="#8884d8"
                          dataKey="value"
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        >
                          {statusDistribution.map((entry, index) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={entry.name === '正常' ? '#10b981' : entry.name === '即将到期' ? '#f59e0b' : '#ef4444'}
                            />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-warning-500" />
                  闲置授权识别（使用率 &lt; 60%）
                </h3>
                <p className="text-sm text-gray-500 mb-4">
                  以下许可证使用率较低，建议在下次续期时缩减采购数量，预计可节约 <span className="font-semibold text-danger-600">{formatCurrency(potentialSavings)}</span>
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="px-4 py-3 text-left font-semibold text-gray-900">软件产品</th>
                        <th className="px-4 py-3 text-left font-semibold text-gray-900">版本</th>
                        <th className="px-4 py-3 text-left font-semibold text-gray-900">供应商</th>
                        <th className="px-4 py-3 text-center font-semibold text-gray-900">总购买</th>
                        <th className="px-4 py-3 text-center font-semibold text-gray-900">已分配</th>
                        <th className="px-4 py-3 text-center font-semibold text-gray-900">闲置数量</th>
                        <th className="px-4 py-3 text-center font-semibold text-gray-900">使用率</th>
                        <th className="px-4 py-3 text-right font-semibold text-gray-900">可节约金额</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {idleLicenses.map((license) => {
                        const usageRate = license.purchaseQuantity > 0
                          ? license.allocatedQuantity / license.purchaseQuantity
                          : 0;
                        const idleCount = license.purchaseQuantity - license.allocatedQuantity;
                        const unitCost = license.purchaseQuantity > 0 ? license.cost / license.purchaseQuantity : 0;
                        const saving = idleCount * unitCost;

                        return (
                          <tr key={license.id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-4 py-3 font-medium text-gray-900">{license.productName}</td>
                            <td className="px-4 py-3 text-gray-600">{license.version}</td>
                            <td className="px-4 py-3 text-gray-600">{license.vendor}</td>
                            <td className="px-4 py-3 text-center text-gray-600">{license.purchaseQuantity}</td>
                            <td className="px-4 py-3 text-center text-gray-600">{license.allocatedQuantity}</td>
                            <td className="px-4 py-3 text-center font-medium text-warning-600">{idleCount}</td>
                            <td className="px-4 py-3 text-center">
                              <span className="inline-flex items-center gap-2">
                                <div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-danger-500 rounded-full"
                                    style={{ width: `${usageRate * 100}%` }}
                                  />
                                </div>
                                <span className="text-danger-600 font-medium">{(usageRate * 100).toFixed(0)}%</span>
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right font-medium text-danger-600">{formatCurrency(saving)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'cost' && (
            <div className="space-y-8">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">月度采购趋势</h3>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={monthlyTrend}>
                      <defs>
                        <linearGradient id="colorCost" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis yAxisId="left" />
                      <YAxis yAxisId="right" orientation="right" />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend />
                      <Area
                        yAxisId="left"
                        type="monotone"
                        dataKey="采购金额"
                        stroke="#2563eb"
                        fillOpacity={1}
                        fill="url(#colorCost)"
                      />
                      <Area
                        yAxisId="right"
                        type="monotone"
                        dataKey="授权数量"
                        stroke="#10b981"
                        fillOpacity={1}
                        fill="url(#colorCount)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">成本分析明细</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="px-4 py-3 text-left font-semibold text-gray-900">软件产品</th>
                        <th className="px-4 py-3 text-left font-semibold text-gray-900">供应商</th>
                        <th className="px-4 py-3 text-center font-semibold text-gray-900">授权方式</th>
                        <th className="px-4 py-3 text-center font-semibold text-gray-900">数量</th>
                        <th className="px-4 py-3 text-right font-semibold text-gray-900">采购金额</th>
                        <th className="px-4 py-3 text-right font-semibold text-gray-900">单价</th>
                        <th className="px-4 py-3 text-center font-semibold text-gray-900">使用率</th>
                        <th className="px-4 py-3 text-right font-semibold text-gray-900">成本效率</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {licenses
                        .slice()
                        .sort((a, b) => b.cost - a.cost)
                        .map((license) => {
                          const usageRate = license.purchaseQuantity > 0
                            ? license.allocatedQuantity / license.purchaseQuantity
                            : 0;
                          const unitCost = license.purchaseQuantity > 0 ? license.cost / license.purchaseQuantity : 0;
                          const efficiency = usageRate > 0 ? license.cost / (license.allocatedQuantity || 1) : license.cost;

                          return (
                            <tr key={license.id} className="hover:bg-gray-50 transition-colors">
                              <td className="px-4 py-3 font-medium text-gray-900">{license.productName}</td>
                              <td className="px-4 py-3 text-gray-600">{license.vendor}</td>
                              <td className="px-4 py-3 text-center text-gray-600">
                                {LicenseTypeLabels[license.licenseType]}
                              </td>
                              <td className="px-4 py-3 text-center text-gray-600">{license.purchaseQuantity}</td>
                              <td className="px-4 py-3 text-right font-medium text-gray-900">{formatCurrency(license.cost)}</td>
                              <td className="px-4 py-3 text-right text-gray-600">{formatCurrency(unitCost)}</td>
                              <td className="px-4 py-3 text-center">
                                <span className={cn(
                                  'px-2 py-1 rounded-full text-xs font-medium',
                                  usageRate >= 0.8 ? 'bg-success-100 text-success-700' :
                                  usageRate >= 0.6 ? 'bg-primary-100 text-primary-700' :
                                  'bg-warning-100 text-warning-700'
                                )}>
                                  {(usageRate * 100).toFixed(0)}%
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right text-gray-600">{formatCurrency(efficiency)}/用户</td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'vendor' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">供应商许可证数量分布</h3>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={vendorData}
                          cx="50%"
                          cy="50%"
                          outerRadius={120}
                          fill="#8884d8"
                          dataKey="value"
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        >
                          {vendorData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">供应商采购金额对比</h3>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={vendorData} layout="vertical" margin={{ left: 80 }}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" tickFormatter={(value) => formatCurrency(value)} />
                        <YAxis type="category" dataKey="name" width={70} />
                        <Tooltip
                          formatter={(value: number, name: string) => [
                            name === 'cost' ? formatCurrency(value) : value,
                            name === 'cost' ? '采购金额' : name === 'licenses' ? '授权数量' : '许可证数'
                          ]}
                        />
                        <Legend />
                        <Bar dataKey="cost" name="采购金额" fill="#2563eb" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">供应商详细分析</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="px-4 py-3 text-left font-semibold text-gray-900">供应商</th>
                        <th className="px-4 py-3 text-center font-semibold text-gray-900">许可证数</th>
                        <th className="px-4 py-3 text-center font-semibold text-gray-900">总授权数</th>
                        <th className="px-4 py-3 text-center font-semibold text-gray-900">已分配</th>
                        <th className="px-4 py-3 text-center font-semibold text-gray-900">使用率</th>
                        <th className="px-4 py-3 text-right font-semibold text-gray-900">采购总金额</th>
                        <th className="px-4 py-3 text-right font-semibold text-gray-900">平均单价</th>
                        <th className="px-4 py-3 text-center font-semibold text-gray-900">占比</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {vendorData.map((vendor) => {
                        const vendorLicenses = licenses.filter(l => l.vendor === vendor.name);
                        const totalQty = vendorLicenses.reduce((sum, l) => sum + l.purchaseQuantity, 0);
                        const allocatedQty = vendorLicenses.reduce((sum, l) => sum + l.allocatedQuantity, 0);
                        const usageRate = totalQty > 0 ? allocatedQty / totalQty : 0;
                        const avgUnitCost = totalQty > 0 ? vendor.cost / totalQty : 0;
                        const percentage = totalCost > 0 ? (vendor.cost / totalCost) * 100 : 0;

                        return (
                          <tr key={vendor.name} className="hover:bg-gray-50 transition-colors">
                            <td className="px-4 py-3 font-medium text-gray-900">{vendor.name}</td>
                            <td className="px-4 py-3 text-center text-gray-600">{vendor.count}</td>
                            <td className="px-4 py-3 text-center text-gray-600">{totalQty}</td>
                            <td className="px-4 py-3 text-center text-gray-600">{allocatedQty}</td>
                            <td className="px-4 py-3 text-center">
                              <span className={cn(
                                'px-2 py-1 rounded-full text-xs font-medium',
                                usageRate >= 0.8 ? 'bg-success-100 text-success-700' :
                                usageRate >= 0.6 ? 'bg-primary-100 text-primary-700' :
                                'bg-warning-100 text-warning-700'
                              )}>
                                {(usageRate * 100).toFixed(0)}%
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right font-medium text-gray-900">{formatCurrency(vendor.cost)}</td>
                            <td className="px-4 py-3 text-right text-gray-600">{formatCurrency(avgUnitCost)}</td>
                            <td className="px-4 py-3 text-center font-medium text-primary-600">{percentage.toFixed(1)}%</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'expiry' && (
            <div className="space-y-8">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">未来12个月到期趋势</h3>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={expiringByMonth}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="到期数量"
                        stroke="#ef4444"
                        strokeWidth={3}
                        dot={{ fill: '#ef4444', r: 6 }}
                        activeDot={{ r: 8 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-danger-50 rounded-lg p-6 border border-danger-100">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-danger-100 rounded-lg">
                      <AlertTriangle className="w-6 h-6 text-danger-600" />
                    </div>
                    <div>
                      <p className="text-3xl font-bold text-danger-700">
                        {licenses.filter(l => getDaysUntilExpiry(l.expiryDate) <= 7 && getDaysUntilExpiry(l.expiryDate) >= 0).length}
                      </p>
                      <p className="text-sm text-danger-600">7天内到期</p>
                    </div>
                  </div>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {licenses
                      .filter(l => {
                        const days = getDaysUntilExpiry(l.expiryDate);
                        return days <= 7 && days >= 0;
                      })
                      .map(l => (
                        <div key={l.id} className="flex items-center justify-between text-sm">
                          <span className="text-danger-800 truncate">{l.productName}</span>
                          <span className="text-danger-600 font-medium">{getDaysLabel(getDaysUntilExpiry(l.expiryDate))}</span>
                        </div>
                      ))}
                  </div>
                </div>

                <div className="bg-warning-50 rounded-lg p-6 border border-warning-100">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-warning-100 rounded-lg">
                      <Clock className="w-6 h-6 text-warning-600" />
                    </div>
                    <div>
                      <p className="text-3xl font-bold text-warning-700">
                        {licenses.filter(l => {
                          const days = getDaysUntilExpiry(l.expiryDate);
                          return days > 7 && days <= 30;
                        }).length}
                      </p>
                      <p className="text-sm text-warning-600">30天内到期</p>
                    </div>
                  </div>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {licenses
                      .filter(l => {
                        const days = getDaysUntilExpiry(l.expiryDate);
                        return days > 7 && days <= 30;
                      })
                      .map(l => (
                        <div key={l.id} className="flex items-center justify-between text-sm">
                          <span className="text-warning-800 truncate">{l.productName}</span>
                          <span className="text-warning-600 font-medium">{getDaysLabel(getDaysUntilExpiry(l.expiryDate))}</span>
                        </div>
                      ))}
                  </div>
                </div>

                <div className="bg-primary-50 rounded-lg p-6 border border-primary-100">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-primary-100 rounded-lg">
                      <Calendar className="w-6 h-6 text-primary-600" />
                    </div>
                    <div>
                      <p className="text-3xl font-bold text-primary-700">
                        {licenses.filter(l => {
                          const days = getDaysUntilExpiry(l.expiryDate);
                          return days > 30 && days <= 60;
                        }).length}
                      </p>
                      <p className="text-sm text-primary-600">60天内到期</p>
                    </div>
                  </div>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {licenses
                      .filter(l => {
                        const days = getDaysUntilExpiry(l.expiryDate);
                        return days > 30 && days <= 60;
                      })
                      .map(l => (
                        <div key={l.id} className="flex items-center justify-between text-sm">
                          <span className="text-primary-800 truncate">{l.productName}</span>
                          <span className="text-primary-600 font-medium">{getDaysLabel(getDaysUntilExpiry(l.expiryDate))}</span>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Analytics;
