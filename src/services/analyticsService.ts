import { addMonths, format, parseISO } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { storage } from '@/utils/storage';
import type { UsageStats, CostData, License } from './types';

const LICENSES_KEY = 'licenses';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const analyticsService = {
  async getUsageStats(): Promise<UsageStats[]> {
    await delay(300);
    const licenses = storage.get<License[]>(LICENSES_KEY, []);
    return licenses
      .map((l) => {
        const usageRate = l.purchaseQuantity > 0 ? l.allocatedQuantity / l.purchaseQuantity : 0;
        return {
          licenseId: l.id,
          productName: l.productName,
          vendor: l.vendor,
          purchaseQuantity: l.purchaseQuantity,
          allocatedQuantity: l.allocatedQuantity,
          usageRate,
          isIdle: usageRate < 0.6,
          licenseType: l.licenseType,
          allocated: l.allocatedQuantity,
          total: l.purchaseQuantity,
        };
      })
      .sort((a, b) => b.usageRate - a.usageRate);
  },

  async getExpiringLicenses(days: number): Promise<License[]> {
    await delay(200);
    const licenses = storage.get<License[]>(LICENSES_KEY, []);
    const now = new Date();
    const threshold = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

    return licenses
      .filter((l) => {
        const expiry = parseISO(l.expiryDate);
        return expiry <= threshold && expiry >= now;
      })
      .sort((a, b) => parseISO(a.expiryDate).getTime() - parseISO(b.expiryDate).getTime());
  },

  async getCostAnalytics(): Promise<CostData> {
    await delay(400);
    const licenses = storage.get<License[]>(LICENSES_KEY, []);

    const totalCost = licenses.reduce((sum, l) => sum + l.cost, 0);

    const vendorMap = new Map<string, number>();
    licenses.forEach((l) => {
      const current = vendorMap.get(l.vendor) || 0;
      vendorMap.set(l.vendor, current + l.cost);
    });
    const byVendor = Array.from(vendorMap.entries())
      .map(([vendor, cost]) => ({ vendor, cost }))
      .sort((a, b) => b.cost - a.cost);

    const now = new Date();
    const monthlyTrend: { month: string; cost: number }[] = [];
    for (let i = 11; i >= 0; i--) {
      const monthDate = addMonths(now, -i);
      const monthKey = format(monthDate, 'yyyy-MM', { locale: zhCN });
      const monthCost = licenses
        .filter((l) => {
          const purchaseMonth = format(parseISO(l.purchaseDate), 'yyyy-MM', { locale: zhCN });
          return purchaseMonth === monthKey;
        })
        .reduce((sum, l) => sum + l.cost, 0);
      monthlyTrend.push({ month: format(monthDate, 'M月', { locale: zhCN }), cost: monthCost });
    }

    const byDepartment = [
      { department: '研发部', cost: Math.round(totalCost * 0.45) },
      { department: '设计部', cost: Math.round(totalCost * 0.2) },
      { department: 'IT部', cost: Math.round(totalCost * 0.2) },
      { department: '销售部', cost: Math.round(totalCost * 0.1) },
      { department: '其他', cost: Math.round(totalCost * 0.05) },
    ];

    return {
      totalCost,
      byVendor,
      monthlyTrend,
      byDepartment,
    };
  },

  async getDashboardStats(): Promise<{
    totalLicenses: number;
    expiringSoon: number;
    totalValue: number;
    pendingApplications: number;
    idleCount: number;
  }> {
    await delay(200);
    const licenses = storage.get<License[]>(LICENSES_KEY, []);
    const now = new Date();
    const threshold60 = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);

    let expiringSoon = 0;
    let idleCount = 0;
    let totalValue = 0;

    licenses.forEach((l) => {
      totalValue += l.cost;
      const expiry = parseISO(l.expiryDate);
      if (expiry <= threshold60 && expiry >= now) {
        expiringSoon++;
      }
      const usageRate = l.purchaseQuantity > 0 ? l.allocatedQuantity / l.purchaseQuantity : 0;
      if (usageRate < 0.6) {
        idleCount++;
      }
    });

    return {
      totalLicenses: licenses.length,
      expiringSoon,
      totalValue,
      pendingApplications: 2,
      idleCount,
    };
  },

  async getLicensesByMonth(year: number, month: number): Promise<Map<number, License[]>> {
    await delay(200);
    const licenses = storage.get<License[]>(LICENSES_KEY, []);
    const result = new Map<number, License[]>();

    licenses.forEach((l) => {
      const expiry = parseISO(l.expiryDate);
      if (expiry.getFullYear() === year && expiry.getMonth() === month - 1) {
        const day = expiry.getDate();
        if (!result.has(day)) {
          result.set(day, []);
        }
        result.get(day)!.push(l);
      }
    });

    return result;
  },
};
