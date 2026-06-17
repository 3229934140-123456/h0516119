import { create } from 'zustand';
import type { Application, ApplicationFilter, ApplicationStatus } from '@/services/types';
import { applicationService } from '@/services/applicationService';

interface ApplicationState {
  applications: Application[];
  loading: boolean;
  error: string | null;
  pendingCount: number;
  fetchApplications: (filters?: ApplicationFilter) => Promise<void>;
  submitApplication: (data: Omit<Application, 'id' | 'status' | 'submittedAt'>) => Promise<Application>;
  reviewApplication: (
    id: string,
    status: ApplicationStatus,
    comment: string,
    reviewedBy: string
  ) => Promise<Application>;
  fetchPendingCount: () => Promise<void>;
  clearError: () => void;
}

export const useApplicationStore = create<ApplicationState>((set, get) => ({
  applications: [],
  loading: false,
  error: null,
  pendingCount: 0,

  fetchApplications: async (filters?: ApplicationFilter) => {
    set({ loading: true, error: null });
    try {
      const applications = await applicationService.getApplications(filters);
      set({ applications });
    } catch (e) {
      set({ error: e instanceof Error ? e.message : '获取申请列表失败' });
    } finally {
      set({ loading: false });
    }
  },

  submitApplication: async (data) => {
    set({ loading: true, error: null });
    try {
      const application = await applicationService.submitApplication(data);
      await get().fetchApplications();
      await get().fetchPendingCount();
      return application;
    } catch (e) {
      set({ error: e instanceof Error ? e.message : '提交申请失败' });
      throw e;
    } finally {
      set({ loading: false });
    }
  },

  reviewApplication: async (id, status, comment, reviewedBy) => {
    set({ loading: true, error: null });
    try {
      const application = await applicationService.reviewApplication(
        id,
        status,
        comment,
        reviewedBy
      );
      await get().fetchApplications();
      await get().fetchPendingCount();
      return application;
    } catch (e) {
      set({ error: e instanceof Error ? e.message : '审批失败' });
      throw e;
    } finally {
      set({ loading: false });
    }
  },

  fetchPendingCount: async () => {
    try {
      const count = await applicationService.getPendingCount();
      set({ pendingCount: count });
    } catch (e) {
      console.error('获取待审批数量失败:', e);
    }
  },

  clearError: () => set({ error: null }),
}));
