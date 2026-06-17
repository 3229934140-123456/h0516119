export type LicenseType = 'per_seat' | 'per_device' | 'enterprise';
export type LicenseStatus = 'active' | 'expiring_soon' | 'expired';
export type ApplicationStatus = 'pending' | 'approved' | 'rejected';
export type UserRole = 'admin' | 'manager' | 'employee';
export type ReminderType = 'expiry_60d' | 'expiry_30d' | 'expiry_7d' | 'expired';

export interface User {
  id: string;
  username: string;
  name: string;
  email: string;
  department: string;
  role: UserRole;
  avatar?: string;
}

export interface License {
  id: string;
  productName: string;
  version: string;
  vendor: string;
  purchaseQuantity: number;
  allocatedQuantity: number;
  purchaseDate: string;
  expiryDate: string;
  licenseType: LicenseType;
  cost: number;
  purchaseOrder: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  [key: string]: any;
}

export interface Allocation {
  id: string;
  licenseId: string;
  userId: string;
  assignedAt: string;
  assignedBy: string;
  status: 'active' | 'revoked';
  revokedAt?: string;
}

export interface Application {
  id: string;
  licenseId: string;
  userId: string;
  reason: string;
  status: ApplicationStatus;
  submittedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewComment?: string;
  [key: string]: any;
}

export interface Reminder {
  id: string;
  licenseId: string;
  type: ReminderType;
  sentAt: string;
  acknowledged: boolean;
  acknowledgedAt?: string;
}

export interface LicenseFilter {
  productName?: string;
  licenseType?: LicenseType;
  status?: LicenseStatus;
  vendor?: string;
}

export interface ApplicationFilter {
  status?: ApplicationStatus;
  userId?: string;
  licenseId?: string;
}

export interface UsageStats {
  licenseId: string;
  productName: string;
  vendor: string;
  purchaseQuantity: number;
  allocatedQuantity: number;
  usageRate: number;
  isIdle: boolean;
  licenseType: LicenseType;
  allocated: number;
  total: number;
}

export interface CostData {
  totalCost: number;
  byVendor: { vendor: string; cost: number }[];
  monthlyTrend: { month: string; cost: number }[];
  byDepartment: { department: string; cost: number }[];
}

export interface ImportLicense {
  productName: string;
  version: string;
  vendor: string;
  purchaseQuantity: number;
  purchaseDate: string;
  expiryDate: string;
  licenseType: LicenseType;
  cost: number;
  purchaseOrder: string;
  description?: string;
}

export interface ImportResult {
  success: number;
  failed: number;
  errors: string[];
}

export const LicenseTypeLabels: Record<LicenseType, string> = {
  per_seat: '按座位',
  per_device: '按设备',
  enterprise: '企业授权',
};

export const LicenseStatusLabels: Record<LicenseStatus, string> = {
  active: '有效',
  expiring_soon: '即将到期',
  expired: '已过期',
};

export const ApplicationStatusLabels: Record<ApplicationStatus, string> = {
  pending: '待审批',
  approved: '已通过',
  rejected: '已拒绝',
};

export const UserRoleLabels: Record<UserRole, string> = {
  admin: '系统管理员',
  manager: '部门经理',
  employee: '普通员工',
};
