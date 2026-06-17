import type { User, License, Allocation, Application, Reminder } from './types';

export const mockUsers: User[] = [
  { id: 'u1', username: 'admin', name: '张管理员', email: 'admin@company.com', department: 'IT部', role: 'admin' },
  { id: 'u2', username: 'li.manager', name: '李经理', email: 'li.manager@company.com', department: '研发部', role: 'manager' },
  { id: 'u3', username: 'wang.dev', name: '王开发', email: 'wang.dev@company.com', department: '研发部', role: 'employee' },
  { id: 'u4', username: 'zhao.design', name: '赵设计', email: 'zhao.design@company.com', department: '设计部', role: 'employee' },
  { id: 'u5', username: 'chen.eng', name: '陈工程', email: 'chen.eng@company.com', department: '工程部', role: 'employee' },
  { id: 'u6', username: 'sun.finance', name: '孙财务', email: 'sun.finance@company.com', department: '财务部', role: 'employee' },
  { id: 'u7', username: 'zhou.hr', name: '周人事', email: 'zhou.hr@company.com', department: '人事部', role: 'employee' },
  { id: 'u8', username: 'wu.qa', name: '吴测试', email: 'wu.qa@company.com', department: '测试部', role: 'employee' },
];

const now = new Date();
const addDays = (days: number) => {
  const d = new Date(now);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

const addMonths = (months: number) => {
  const d = new Date(now);
  d.setMonth(d.getMonth() + months);
  return d.toISOString().split('T')[0];
};

export const mockLicenses: License[] = [
  {
    id: 'l1',
    productName: 'JetBrains All Products Pack',
    version: '2024.x',
    vendor: 'JetBrains',
    purchaseQuantity: 50,
    allocatedQuantity: 38,
    purchaseDate: addMonths(-5),
    expiryDate: addMonths(7),
    licenseType: 'per_seat',
    cost: 150000,
    purchaseOrder: 'PO-2024-001',
    description: '包含IntelliJ IDEA, PyCharm, WebStorm等全部产品',
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  },
  {
    id: 'l2',
    productName: 'Adobe Creative Cloud',
    version: '2024',
    vendor: 'Adobe',
    purchaseQuantity: 20,
    allocatedQuantity: 18,
    purchaseDate: addMonths(-3),
    expiryDate: addMonths(9),
    licenseType: 'per_seat',
    cost: 96000,
    purchaseOrder: 'PO-2024-015',
    description: '包含Photoshop, Illustrator, Premiere Pro等设计软件',
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  },
  {
    id: 'l3',
    productName: 'Microsoft Office 365 E3',
    version: 'E3',
    vendor: 'Microsoft',
    purchaseQuantity: 200,
    allocatedQuantity: 195,
    purchaseDate: addMonths(-6),
    expiryDate: addMonths(6),
    licenseType: 'per_seat',
    cost: 288000,
    purchaseOrder: 'PO-2023-120',
    description: '企业版Office套件，包含Word, Excel, PowerPoint等',
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  },
  {
    id: 'l4',
    productName: 'AutoCAD',
    version: '2025',
    vendor: 'Autodesk',
    purchaseQuantity: 10,
    allocatedQuantity: 5,
    purchaseDate: addMonths(-4),
    expiryDate: addMonths(8),
    licenseType: 'per_seat',
    cost: 85000,
    purchaseOrder: 'PO-2024-008',
    description: '计算机辅助设计软件，用于工程制图',
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  },
  {
    id: 'l5',
    productName: 'Windows Server 2022',
    version: '2022 Datacenter',
    vendor: 'Microsoft',
    purchaseQuantity: 16,
    allocatedQuantity: 16,
    purchaseDate: addMonths(-5),
    expiryDate: addMonths(19),
    licenseType: 'per_device',
    cost: 128000,
    purchaseOrder: 'PO-2024-003',
    description: '服务器操作系统数据中心版',
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  },
  {
    id: 'l6',
    productName: 'Oracle Database Enterprise',
    version: '19c',
    vendor: 'Oracle',
    purchaseQuantity: 1,
    allocatedQuantity: 1,
    purchaseDate: addMonths(-12),
    expiryDate: addDays(45),
    licenseType: 'enterprise',
    cost: 500000,
    purchaseOrder: 'PO-2023-089',
    description: '企业级关系型数据库',
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  },
  {
    id: 'l7',
    productName: 'Figma Professional',
    version: 'Professional',
    vendor: 'Figma',
    purchaseQuantity: 30,
    allocatedQuantity: 25,
    purchaseDate: addMonths(-2),
    expiryDate: addMonths(10),
    licenseType: 'per_seat',
    cost: 54000,
    purchaseOrder: 'PO-2024-025',
    description: 'UI/UX设计协作工具',
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  },
  {
    id: 'l8',
    productName: 'Postman Enterprise',
    version: 'Enterprise',
    vendor: 'Postman',
    purchaseQuantity: 25,
    allocatedQuantity: 12,
    purchaseDate: addMonths(-3),
    expiryDate: addDays(20),
    licenseType: 'per_seat',
    cost: 72000,
    purchaseOrder: 'PO-2024-030',
    description: 'API测试和开发平台企业版',
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  },
  {
    id: 'l9',
    productName: 'Salesforce CRM',
    version: 'Enterprise',
    vendor: 'Salesforce',
    purchaseQuantity: 80,
    allocatedQuantity: 78,
    purchaseDate: addMonths(-1),
    expiryDate: addMonths(11),
    licenseType: 'per_seat',
    cost: 960000,
    purchaseOrder: 'PO-2024-050',
    description: '客户关系管理系统企业版',
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  },
  {
    id: 'l10',
    productName: 'SAP ERP',
    version: 'S/4HANA',
    vendor: 'SAP',
    purchaseQuantity: 1,
    allocatedQuantity: 1,
    purchaseDate: addMonths(-10),
    expiryDate: addDays(180),
    licenseType: 'enterprise',
    cost: 2000000,
    purchaseOrder: 'PO-2023-200',
    description: '企业资源规划系统',
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  },
];

export const mockAllocations: Allocation[] = mockLicenses.flatMap((license) => {
  const allocations: Allocation[] = [];
  const allocatedCount = license.allocatedQuantity;
  const availableUsers = mockUsers.filter((u) => u.role !== 'admin');

  for (let i = 0; i < allocatedCount; i++) {
    const user = availableUsers[i % availableUsers.length];
    allocations.push({
      id: `a-${license.id}-${i}`,
      licenseId: license.id,
      userId: user.id,
      assignedAt: new Date(now.getTime() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
      assignedBy: 'u1',
      status: 'active',
    });
  }
  return allocations;
});

export const mockApplications: Application[] = [
  {
    id: 'app1',
    licenseId: 'l1',
    userId: 'u3',
    reason: '项目开发需要使用IntelliJ IDEA',
    status: 'approved',
    submittedAt: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    reviewedBy: 'u2',
    reviewedAt: new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000).toISOString(),
    reviewComment: '项目需要，同意分配',
  },
  {
    id: 'app2',
    licenseId: 'l2',
    userId: 'u4',
    reason: '设计工作需要Photoshop和Illustrator',
    status: 'approved',
    submittedAt: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    reviewedBy: 'u1',
    reviewedAt: new Date(now.getTime() - 9 * 24 * 60 * 60 * 1000).toISOString(),
    reviewComment: '设计岗位标配，同意',
  },
  {
    id: 'app3',
    licenseId: 'l4',
    userId: 'u5',
    reason: '工程项目制图需要使用AutoCAD',
    status: 'pending',
    submittedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'app4',
    licenseId: 'l8',
    userId: 'u8',
    reason: 'API测试工作需要使用Postman',
    status: 'pending',
    submittedAt: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'app5',
    licenseId: 'l1',
    userId: 'u6',
    reason: '想学习Python编程，需要PyCharm',
    status: 'rejected',
    submittedAt: new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000).toISOString(),
    reviewedBy: 'u2',
    reviewedAt: new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000).toISOString(),
    reviewComment: '非工作必需，暂不分配',
  },
];

export const mockReminders: Reminder[] = [
  {
    id: 'r1',
    licenseId: 'l6',
    type: 'expiry_60d',
    sentAt: new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000).toISOString(),
    acknowledged: true,
    acknowledgedAt: new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'r2',
    licenseId: 'l6',
    type: 'expiry_30d',
    sentAt: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    acknowledged: false,
  },
  {
    id: 'r3',
    licenseId: 'l8',
    type: 'expiry_30d',
    sentAt: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    acknowledged: false,
  },
  {
    id: 'r4',
    licenseId: 'l3',
    type: 'expiry_60d',
    sentAt: new Date().toISOString(),
    acknowledged: false,
  },
];
