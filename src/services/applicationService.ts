import { storage } from '@/utils/storage';
import { licenseService } from './licenseService';
import type { Application, ApplicationFilter, ApplicationStatus } from './types';
import { mockApplications } from './mockData';

const APPLICATIONS_KEY = 'applications';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const initData = () => {
  if (!storage.get<Application[]>(APPLICATIONS_KEY, null)) {
    storage.set(APPLICATIONS_KEY, mockApplications);
  }
};

initData();

export const applicationService = {
  async getApplications(filters?: ApplicationFilter): Promise<Application[]> {
    await delay(300);
    let applications = storage.get<Application[]>(APPLICATIONS_KEY, []);

    if (filters) {
      if (filters.status) {
        applications = applications.filter((a) => a.status === filters.status);
      }
      if (filters.userId) {
        applications = applications.filter((a) => a.userId === filters.userId);
      }
      if (filters.licenseId) {
        applications = applications.filter((a) => a.licenseId === filters.licenseId);
      }
    }

    return applications.sort(
      (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );
  },

  async getApplicationById(id: string): Promise<Application | null> {
    await delay(200);
    const applications = storage.get<Application[]>(APPLICATIONS_KEY, []);
    return applications.find((a) => a.id === id) || null;
  },

  async submitApplication(
    data: Omit<Application, 'id' | 'status' | 'submittedAt'>
  ): Promise<Application> {
    await delay(300);
    const licenses = await licenseService.getAvailableLicenses();
    const license = licenses.find((l) => l.id === data.licenseId);

    if (!license) {
      throw new Error('该许可证没有可用的授权数量，请联系管理员申请采购');
    }

    const applications = storage.get<Application[]>(APPLICATIONS_KEY, []);
    const existingPending = applications.find(
      (a) =>
        a.licenseId === data.licenseId &&
        a.userId === data.userId &&
        a.status === 'pending'
    );
    if (existingPending) {
      throw new Error('您已有该许可证的待审批申请');
    }

    const newApplication: Application = {
      ...data,
      id: `app${Date.now()}`,
      status: 'pending',
      submittedAt: new Date().toISOString(),
    } as Application;

    applications.unshift(newApplication);
    storage.set(APPLICATIONS_KEY, applications);
    return newApplication;
  },

  async reviewApplication(
    id: string,
    status: ApplicationStatus,
    comment: string,
    reviewedBy: string
  ): Promise<Application> {
    await delay(300);
    const applications = storage.get<Application[]>(APPLICATIONS_KEY, []);
    const index = applications.findIndex((a) => a.id === id);
    if (index === -1) throw new Error('Application not found');

    if (applications[index].status !== 'pending') {
      throw new Error('该申请已处理，无法重复审批');
    }

    if (status === 'approved') {
      const app = applications[index];
      try {
        await licenseService.allocateLicense(app.licenseId, app.userId, reviewedBy);
      } catch (e) {
        throw e;
      }
    }

    applications[index] = {
      ...applications[index],
      status,
      reviewComment: comment,
      reviewedBy,
      reviewedAt: new Date().toISOString(),
    };
    storage.set(APPLICATIONS_KEY, applications);
    return applications[index];
  },

  async getPendingCount(): Promise<number> {
    await delay(100);
    const applications = storage.get<Application[]>(APPLICATIONS_KEY, []);
    return applications.filter((a) => a.status === 'pending').length;
  },
};
