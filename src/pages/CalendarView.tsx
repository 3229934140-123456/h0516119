import React, { useEffect, useState, useMemo } from 'react';
import {
  Calendar, ChevronLeft, ChevronRight, AlertTriangle,
  Package, RefreshCw, Clock, X
} from 'lucide-react';
import { Modal } from '@/components/Modal/Modal';
import { StatusBadge } from '@/components/StatusBadge/StatusBadge';
import { useLicenseStore } from '@/store/useLicenseStore';
import { analyticsService } from '@/services/analyticsService';
import {
  getMonthDays, getFullMonthName, getDaysUntilExpiry,
  getDaysLabel, formatDate, getLicenseStatus
} from '@/utils/dateUtils';
import { LicenseTypeLabels } from '@/services/types';
import type { License } from '@/services/types';
import { cn } from '@/lib/utils';
import { addMonths, subMonths, isSameMonth, isToday, getDate } from 'date-fns';
import { zhCN } from 'date-fns/locale';

const CalendarView: React.FC = () => {
  const { licenses, fetchLicenses, loading } = useLicenseStore();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [dayLicenses, setDayLicenses] = useState<License[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [licenseMap, setLicenseMap] = useState<Map<number, License[]>>(new Map());
  const [loadingCalendar, setLoadingCalendar] = useState(false);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth() + 1;

  useEffect(() => {
    fetchLicenses();
  }, [fetchLicenses]);

  useEffect(() => {
    loadMonthData();
  }, [year, month, licenses]);

  const loadMonthData = async () => {
    setLoadingCalendar(true);
    try {
      const data = await analyticsService.getLicensesByMonth(year, month);
      setLicenseMap(data);
    } catch (error) {
      console.error('加载日历数据失败:', error);
    } finally {
      setLoadingCalendar(false);
    }
  };

  const monthDays = useMemo(() => getMonthDays(year, month), [year, month]);

  const handlePrevMonth = () => {
    setCurrentDate(subMonths(currentDate, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(addMonths(currentDate, 1));
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  const handleDayClick = (day: number) => {
    const licenses = licenseMap.get(day) || [];
    if (licenses.length > 0) {
      setSelectedDay(day);
      setDayLicenses(licenses);
      setModalOpen(true);
    }
  };

  const getDayClass = (date: Date, day: number) => {
    const dayLicenses = licenseMap.get(day) || [];
    const hasExpiring = dayLicenses.length > 0;
    const isCurrentMonth = isSameMonth(date, currentDate);
    const isTodayDate = isToday(date);

    let urgentLevel = 0;
    if (hasExpiring) {
      const now = new Date();
      dayLicenses.forEach(l => {
        const days = getDaysUntilExpiry(l.expiryDate);
        if (days <= 7) urgentLevel = Math.max(urgentLevel, 3);
        else if (days <= 30) urgentLevel = Math.max(urgentLevel, 2);
        else if (days <= 60) urgentLevel = Math.max(urgentLevel, 1);
      });
    }

    return cn(
      'relative min-h-24 p-2 border border-gray-100 transition-all duration-200',
      isCurrentMonth ? 'bg-white' : 'bg-gray-50',
      hasExpiring && isCurrentMonth && 'cursor-pointer hover:bg-primary-50',
      isTodayDate && 'ring-2 ring-primary-500 ring-inset',
      urgentLevel === 3 && 'bg-danger-50/50',
      urgentLevel === 2 && 'bg-warning-50/50',
      urgentLevel === 1 && 'bg-primary-50/30',
    );
  };

  const getDayNumberClass = (date: Date, day: number) => {
    const isCurrentMonth = isSameMonth(date, currentDate);
    const isTodayDate = isToday(date);

    return cn(
      'text-sm font-medium mb-1',
      isCurrentMonth ? 'text-gray-900' : 'text-gray-400',
      isTodayDate && 'w-6 h-6 rounded-full bg-primary-600 text-white flex items-center justify-center'
    );
  };

  const weekDays = ['日', '一', '二', '三', '四', '五', '六'];

  const monthStats = useMemo(() => {
    let total = 0;
    let urgent = 0;
    let warning = 0;
    let normal = 0;

    licenseMap.forEach((licenses) => {
      licenses.forEach(l => {
        total++;
        const days = getDaysUntilExpiry(l.expiryDate);
        if (days <= 7) urgent++;
        else if (days <= 30) warning++;
        else normal++;
      });
    });

    return { total, urgent, warning, normal };
  }, [licenseMap]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
      minimumFractionDigits: 0,
    }).format(value);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
            <Calendar className="w-8 h-8 text-primary-600" />
            到期日历
          </h1>
          <p className="mt-1 text-gray-500">按月查看即将到期的软件许可证，集中处理续期事宜</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleToday}
            className="px-3 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            今天
          </button>
          <button
            onClick={loadMonthData}
            className="p-2 text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            title="刷新数据"
          >
            <RefreshCw className={cn('w-4 h-4', (loading || loadingCalendar) && 'animate-spin')} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary-50 rounded-lg">
              <Calendar className="w-5 h-5 text-primary-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{monthStats.total}</p>
              <p className="text-xs text-gray-500">本月到期</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-danger-50 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-danger-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{monthStats.urgent}</p>
              <p className="text-xs text-gray-500">7天内到期</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-warning-50 rounded-lg">
              <Clock className="w-5 h-5 text-warning-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{monthStats.warning}</p>
              <p className="text-xs text-gray-500">30天内到期</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-success-50 rounded-lg">
              <Package className="w-5 h-5 text-success-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{monthStats.normal}</p>
              <p className="text-xs text-gray-500">60天内到期</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <button
            onClick={handlePrevMonth}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronLeft className="w-5 h-5 text-gray-600" />
          </button>

          <h2 className="text-lg font-semibold text-gray-900">
            {getFullMonthName(year, month)}
          </h2>

          <button
            onClick={handleNextMonth}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronRight className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-4 px-6 py-3 bg-gray-50 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-danger-500" />
            <span className="text-xs text-gray-600">7天内</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-warning-500" />
            <span className="text-xs text-gray-600">30天内</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-primary-500" />
            <span className="text-xs text-gray-600">60天内</span>
          </div>
        </div>

        <div className="grid grid-cols-7">
          {weekDays.map((day) => (
            <div
              key={day}
              className="px-2 py-3 text-center text-xs font-semibold text-gray-500 bg-gray-50 border-b border-gray-100"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {loadingCalendar ? (
            <div className="col-span-7 py-16 text-center">
              <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm text-gray-500 mt-2">加载日历数据...</p>
            </div>
          ) : (
            monthDays.map((date, index) => {
              const day = getDate(date);
              const dayLicenses = licenseMap.get(day) || [];
              const hasExpiring = dayLicenses.length > 0;

              let maxUrgent = 0;
              dayLicenses.forEach(l => {
                const days = getDaysUntilExpiry(l.expiryDate);
                if (days <= 7) maxUrgent = Math.max(maxUrgent, 3);
                else if (days <= 30) maxUrgent = Math.max(maxUrgent, 2);
                else if (days <= 60) maxUrgent = Math.max(maxUrgent, 1);
              });

              return (
                <div
                  key={index}
                  className={getDayClass(date, day)}
                  onClick={() => handleDayClick(day)}
                >
                  <div className={getDayNumberClass(date, day)}>{day}</div>

                  {hasExpiring && isSameMonth(date, currentDate) && (
                    <div className="space-y-1">
                      {dayLicenses.slice(0, 2).map((license) => {
                        const days = getDaysUntilExpiry(license.expiryDate);
                        return (
                          <div
                            key={license.id}
                            className={cn(
                              'text-xs px-1.5 py-0.5 rounded truncate font-medium',
                              days <= 7 ? 'bg-danger-100 text-danger-700' :
                              days <= 30 ? 'bg-warning-100 text-warning-700' :
                              'bg-primary-100 text-primary-700'
                            )}
                          >
                            {license.productName}
                          </div>
                        );
                      })}
                      {dayLicenses.length > 2 && (
                        <div className="text-xs text-gray-500 font-medium">
                          +{dayLicenses.length - 2} 更多
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); setSelectedDay(null); }}
        title={`${year}年${month}月${selectedDay}日 - 到期许可证`}
        size="xl"
      >
        <div className="space-y-4">
          {dayLicenses.length === 0 ? (
            <div className="py-12 text-center text-gray-500">
              <Calendar className="w-12 h-12 mx-auto text-gray-300 mb-3" />
              <p>当天没有到期的许可证</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
              {dayLicenses.map((license) => {
                const days = getDaysUntilExpiry(license.expiryDate);
                const status = getLicenseStatus(license.expiryDate);
                const usageRate = license.purchaseQuantity > 0
                  ? license.allocatedQuantity / license.purchaseQuantity
                  : 0;

                return (
                  <div
                    key={license.id}
                    className={cn(
                      'p-4 border rounded-lg transition-all hover:shadow-md',
                      days <= 7 ? 'border-danger-200 bg-danger-50/30' :
                      days <= 30 ? 'border-warning-200 bg-warning-50/30' :
                      'border-primary-200 bg-primary-50/30'
                    )}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-semibold text-gray-900 truncate">
                            {license.productName} <span className="text-gray-500 font-normal">{license.version}</span>
                          </h3>
                          <StatusBadge status={status} type="license" />
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                          <div>
                            <span className="text-gray-500">供应商：</span>
                            <span className="text-gray-900">{license.vendor}</span>
                          </div>
                          <div>
                            <span className="text-gray-500">授权方式：</span>
                            <span className="text-gray-900">{LicenseTypeLabels[license.licenseType]}</span>
                          </div>
                          <div>
                            <span className="text-gray-500">授权数量：</span>
                            <span className="text-gray-900">{license.allocatedQuantity}/{license.purchaseQuantity}</span>
                          </div>
                          <div>
                            <span className="text-gray-500">使用率：</span>
                            <span className={cn(
                              'font-medium',
                              usageRate < 0.6 ? 'text-danger-600' : 'text-success-600'
                            )}>
                              {(usageRate * 100).toFixed(0)}%
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 mt-3 pt-3 border-t border-gray-200/50">
                          <div className="flex items-center gap-2">
                            <AlertTriangle className={cn(
                              'w-4 h-4',
                              days <= 7 ? 'text-danger-500' : days <= 30 ? 'text-warning-500' : 'text-primary-500'
                            )} />
                            <span className={cn(
                              'text-sm font-medium',
                              days <= 7 ? 'text-danger-700' : days <= 30 ? 'text-warning-700' : 'text-primary-700'
                            )}>
                              {getDaysLabel(days)}
                            </span>
                          </div>
                          <div className="text-sm text-gray-500">
                            到期日：{formatDate(license.expiryDate)}
                          </div>
                          <div className="text-sm text-gray-500">
                            采购金额：{formatCurrency(license.cost)}
                          </div>
                          <div className="text-sm text-gray-500">
                            订单号：{license.purchaseOrder}
                          </div>
                        </div>
                        {usageRate < 0.6 && (
                          <div className="mt-3 p-2 bg-danger-50 rounded-lg flex items-start gap-2">
                            <AlertTriangle className="w-4 h-4 text-danger-500 flex-shrink-0 mt-0.5" />
                            <p className="text-xs text-danger-700">
                              使用率低于60%，建议续期时缩减采购数量，当前闲置 {license.purchaseQuantity - license.allocatedQuantity} 个授权
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-gray-100">
            <div className="text-sm text-gray-500">
              共 {dayLicenses.length} 个许可证到期
            </div>
            <button
              onClick={() => { setModalOpen(false); setSelectedDay(null); }}
              className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors"
            >
              关闭
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default CalendarView;
