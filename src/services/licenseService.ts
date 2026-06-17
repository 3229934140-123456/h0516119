import { storage } from '@/utils/storage';
import { getLicenseStatus } from '@/utils/dateUtils';
import type {
  License,
  LicenseFilter,
  Allocation,
  ImportLicense,
  ImportResult,
} from './types';
import { mockLicenses, mockAllocations } from './mockData';

const LICENSES_KEY = 'licenses';
const ALLOCATIONS_KEY = 'allocations';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const initData = () => {
  if (!storage.get<License[]>(LICENSES_KEY, null)) {
    storage.set(LICENSES_KEY, mockLicenses);
  }
  if (!storage.get<Allocation[]>(ALLOCATIONS_KEY, null)) {
    storage.set(ALLOCATIONS_KEY, mockAllocations);
  }
};

initData();

export const licenseService = {
  async getLicenses(filters?: LicenseFilter): Promise<License[]> {
    await delay(300);
    let licenses = storage.get<License[]>(LICENSES_KEY, []);

    if (filters) {
      if (filters.productName) {
        licenses = licenses.filter((l) =>
          l.productName.toLowerCase().includes(filters.productName!.toLowerCase())
        );
      }
      if (filters.licenseType) {
        licenses = licenses.filter((l) => l.licenseType === filters.licenseType);
      }
      if (filters.status) {
        licenses = licenses.filter((l) => getLicenseStatus(l.expiryDate) === filters.status);
      }
      if (filters.vendor) {
        licenses = licenses.filter((l) =>
          l.vendor.toLowerCase().includes(filters.vendor!.toLowerCase())
        );
      }
    }

    return licenses.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async getLicenseById(id: string): Promise<License | null> {
    await delay(200);
    const licenses = storage.get<License[]>(LICENSES_KEY, []);
    return licenses.find((l) => l.id === id) || null;
  },

  async createLicense(
    data: Omit<License, 'id' | 'allocatedQuantity' | 'createdAt' | 'updatedAt'>
  ): Promise<License> {
    await delay(300);
    const licenses = storage.get<License[]>(LICENSES_KEY, []);
    const now = new Date().toISOString();
    const newLicense: License = {
      ...data,
      id: `l${Date.now()}`,
      allocatedQuantity: 0,
      createdAt: now,
      updatedAt: now,
    } as License;
    licenses.unshift(newLicense);
    storage.set(LICENSES_KEY, licenses);
    return newLicense;
  },

  async updateLicense(id: string, data: Partial<License>): Promise<License> {
    await delay(300);
    const licenses = storage.get<License[]>(LICENSES_KEY, []);
    const index = licenses.findIndex((l) => l.id === id);
    if (index === -1) throw new Error('License not found');

    licenses[index] = {
      ...licenses[index],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    storage.set(LICENSES_KEY, licenses);
    return licenses[index];
  },

  async deleteLicense(id: string): Promise<void> {
    await delay(300);
    const licenses = storage.get<License[]>(LICENSES_KEY, []);
    const filtered = licenses.filter((l) => l.id !== id);
    storage.set(LICENSES_KEY, filtered);

    const allocations = storage.get<Allocation[]>(ALLOCATIONS_KEY, []);
    const filteredAllocations = allocations.filter((a) => a.licenseId !== id);
    storage.set(ALLOCATIONS_KEY, filteredAllocations);
  },

  async allocateLicense(
    licenseId: string,
    userId: string,
    assignedBy: string
  ): Promise<Allocation> {
    await delay(300);
    const licenses = storage.get<License[]>(LICENSES_KEY, []);
    const license = licenses.find((l) => l.id === licenseId);
    if (!license) throw new Error('License not found');

    const remaining = license.purchaseQuantity - license.allocatedQuantity;
    if (remaining <= 0) {
      throw new Error('没有可用的授权数量，请先申请采购');
    }

    const allocations = storage.get<Allocation[]>(ALLOCATIONS_KEY, []);
    const existing = allocations.find(
      (a) => a.licenseId === licenseId && a.userId === userId && a.status === 'active'
    );
    if (existing) {
      throw new Error('该用户已分配此许可证');
    }

    const newAllocation: Allocation = {
      id: `a-${Date.now()}`,
      licenseId,
      userId,
      assignedAt: new Date().toISOString(),
      assignedBy,
      status: 'active',
    };

    allocations.push(newAllocation);
    storage.set(ALLOCATIONS_KEY, allocations);

    const licenseIndex = licenses.findIndex((l) => l.id === licenseId);
    licenses[licenseIndex].allocatedQuantity += 1;
    licenses[licenseIndex].updatedAt = new Date().toISOString();
    storage.set(LICENSES_KEY, licenses);

    return newAllocation;
  },

  async revokeAllocation(allocationId: string, revokedBy: string): Promise<void> {
    await delay(300);
    const allocations = storage.get<Allocation[]>(ALLOCATIONS_KEY, []);
    const allocation = allocations.find((a) => a.id === allocationId);
    if (!allocation) throw new Error('Allocation not found');

    allocation.status = 'revoked';
    allocation.revokedAt = new Date().toISOString();
    storage.set(ALLOCATIONS_KEY, allocations);

    const licenses = storage.get<License[]>(LICENSES_KEY, []);
    const licenseIndex = licenses.findIndex((l) => l.id === allocation.licenseId);
    if (licenseIndex !== -1) {
      licenses[licenseIndex].allocatedQuantity = Math.max(
        0,
        licenses[licenseIndex].allocatedQuantity - 1
      );
      licenses[licenseIndex].updatedAt = new Date().toISOString();
      storage.set(LICENSES_KEY, licenses);
    }
  },

  async getAllocations(licenseId: string): Promise<Allocation[]> {
    await delay(200);
    const allocations = storage.get<Allocation[]>(ALLOCATIONS_KEY, []);
    return allocations
      .filter((a) => a.licenseId === licenseId)
      .sort((a, b) => new Date(b.assignedAt).getTime() - new Date(a.assignedAt).getTime());
  },

  async getAvailableLicenses(): Promise<License[]> {
    await delay(200);
    const licenses = storage.get<License[]>(LICENSES_KEY, []);
    return licenses.filter(
      (l) =>
        l.allocatedQuantity < l.purchaseQuantity &&
        getLicenseStatus(l.expiryDate) !== 'expired'
    );
  },

  async batchImportLicenses(data: ImportLicense[]): Promise<ImportResult> {
    await delay(500);
    const licenses = storage.get<License[]>(LICENSES_KEY, []);
    const result: ImportResult = {
      success: 0,
      failed: 0,
      errors: [],
    };
    const now = new Date().toISOString();

    data.forEach((item, index) => {
      try {
        if (!item.productName || !item.vendor) {
          throw new Error(`第 ${index + 1} 行：产品名和供应商不能为空`);
        }
        if (item.purchaseQuantity <= 0) {
          throw new Error(`第 ${index + 1} 行：购买数量必须大于0`);
        }

        const newLicense: License = {
          ...item,
          id: `l${Date.now()}-${index}`,
          allocatedQuantity: 0,
          createdAt: now,
          updatedAt: now,
        };
        licenses.unshift(newLicense);
        result.success++;
      } catch (e) {
        result.failed++;
        result.errors.push(e instanceof Error ? e.message : String(e));
      }
    });

    storage.set(LICENSES_KEY, licenses);
    return result;
  },

  async renewLicense(id: string, newExpiryDate: string, newCost?: number): Promise<License> {
    await delay(300);
    const licenses = storage.get<License[]>(LICENSES_KEY, []);
    const index = licenses.findIndex((l) => l.id === id);
    if (index === -1) throw new Error('License not found');

    licenses[index].expiryDate = newExpiryDate;
    if (newCost !== undefined) {
      licenses[index].cost = newCost;
    }
    licenses[index].updatedAt = new Date().toISOString();
    storage.set(LICENSES_KEY, licenses);

    return licenses[index];
  },
};
