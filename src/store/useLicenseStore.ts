import { create } from 'zustand';
import type { License, LicenseFilter, Allocation, ImportLicense, ImportResult } from '@/services/types';
import { licenseService } from '@/services/licenseService';

interface LicenseState {
  licenses: License[];
  loading: boolean;
  error: string | null;
  allocations: Allocation[];
  fetchLicenses: (filters?: LicenseFilter) => Promise<void>;
  fetchLicenseById: (id: string) => Promise<License | null>;
  createLicense: (data: Omit<License, 'id' | 'allocatedQuantity' | 'createdAt' | 'updatedAt'>) => Promise<License>;
  updateLicense: (id: string, data: Partial<License>) => Promise<License>;
  deleteLicense: (id: string) => Promise<void>;
  allocateLicense: (licenseId: string, userId: string, assignedBy: string) => Promise<void>;
  revokeAllocation: (allocationId: string, revokedBy: string) => Promise<void>;
  fetchAllocations: (licenseId: string) => Promise<void>;
  getAvailableLicenses: () => Promise<License[]>;
  batchImport: (data: ImportLicense[]) => Promise<ImportResult>;
  renewLicense: (id: string, newExpiryDate: string, newCost?: number) => Promise<License>;
  clearError: () => void;
}

export const useLicenseStore = create<LicenseState>((set, get) => ({
  licenses: [],
  loading: false,
  error: null,
  allocations: [],

  fetchLicenses: async (filters?: LicenseFilter) => {
    set({ loading: true, error: null });
    try {
      const licenses = await licenseService.getLicenses(filters);
      set({ licenses });
    } catch (e) {
      set({ error: e instanceof Error ? e.message : '获取许可证列表失败' });
    } finally {
      set({ loading: false });
    }
  },

  fetchLicenseById: async (id: string) => {
    set({ loading: true, error: null });
    try {
      return await licenseService.getLicenseById(id);
    } catch (e) {
      set({ error: e instanceof Error ? e.message : '获取许可证详情失败' });
      return null;
    } finally {
      set({ loading: false });
    }
  },

  createLicense: async (data) => {
    set({ loading: true, error: null });
    try {
      const license = await licenseService.createLicense(data);
      await get().fetchLicenses();
      return license;
    } catch (e) {
      set({ error: e instanceof Error ? e.message : '创建许可证失败' });
      throw e;
    } finally {
      set({ loading: false });
    }
  },

  updateLicense: async (id, data) => {
    set({ loading: true, error: null });
    try {
      const license = await licenseService.updateLicense(id, data);
      await get().fetchLicenses();
      return license;
    } catch (e) {
      set({ error: e instanceof Error ? e.message : '更新许可证失败' });
      throw e;
    } finally {
      set({ loading: false });
    }
  },

  deleteLicense: async (id) => {
    set({ loading: true, error: null });
    try {
      await licenseService.deleteLicense(id);
      await get().fetchLicenses();
    } catch (e) {
      set({ error: e instanceof Error ? e.message : '删除许可证失败' });
      throw e;
    } finally {
      set({ loading: false });
    }
  },

  allocateLicense: async (licenseId, userId, assignedBy) => {
    set({ loading: true, error: null });
    try {
      await licenseService.allocateLicense(licenseId, userId, assignedBy);
      await get().fetchLicenses();
      await get().fetchAllocations(licenseId);
    } catch (e) {
      set({ error: e instanceof Error ? e.message : '分配授权失败' });
      throw e;
    } finally {
      set({ loading: false });
    }
  },

  revokeAllocation: async (allocationId, revokedBy) => {
    set({ loading: true, error: null });
    try {
      await licenseService.revokeAllocation(allocationId, revokedBy);
      const allocations = get().allocations.filter((a) => a.id !== allocationId);
      set({ allocations });
      await get().fetchLicenses();
    } catch (e) {
      set({ error: e instanceof Error ? e.message : '回收授权失败' });
      throw e;
    } finally {
      set({ loading: false });
    }
  },

  fetchAllocations: async (licenseId) => {
    set({ loading: true, error: null });
    try {
      const allocations = await licenseService.getAllocations(licenseId);
      set({ allocations });
    } catch (e) {
      set({ error: e instanceof Error ? e.message : '获取分配记录失败' });
    } finally {
      set({ loading: false });
    }
  },

  getAvailableLicenses: async () => {
    return await licenseService.getAvailableLicenses();
  },

  batchImport: async (data) => {
    set({ loading: true, error: null });
    try {
      const result = await licenseService.batchImportLicenses(data);
      await get().fetchLicenses();
      return result;
    } catch (e) {
      set({ error: e instanceof Error ? e.message : '批量导入失败' });
      throw e;
    } finally {
      set({ loading: false });
    }
  },

  renewLicense: async (id, newExpiryDate, newCost) => {
    set({ loading: true, error: null });
    try {
      const license = await licenseService.renewLicense(id, newExpiryDate, newCost);
      await get().fetchLicenses();
      return license;
    } catch (e) {
      set({ error: e instanceof Error ? e.message : '续期失败' });
      throw e;
    } finally {
      set({ loading: false });
    }
  },

  clearError: () => set({ error: null }),
}));
