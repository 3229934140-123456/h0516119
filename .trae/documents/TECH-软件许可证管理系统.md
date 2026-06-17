## 1. 架构设计

```mermaid
graph TD
    A["浏览器端<br/>React 18 + TypeScript"] --> B["状态管理层<br/>Zustand"]
    A --> C["UI组件层<br/>Tailwind CSS 3 + 自定义组件"]
    A --> D["路由层<br/>React Router v6"]
    B --> E["本地数据层<br/>LocalStorage + Mock API"]
    C --> F["图表展示<br/>Recharts"]
    C --> G["日期处理<br/>date-fns"]
    C --> H["图标<br/>Lucide React"]
    
    style A fill:#1e3a5f,color:#fff
    style B fill:#2563eb,color:#fff
    style C fill:#10b981,color:#fff
    style D fill:#f59e0b,color:#fff
    style E fill:#6366f1,color:#fff
    style F fill:#ec4899,color:#fff
    style G fill:#8b5cf6,color:#fff
    style H fill:#14b8a6,color:#fff
```

## 2. 技术描述
- **前端框架**: React@18.2.0 + TypeScript@5
- **构建工具**: Vite@5
- **样式方案**: Tailwind CSS@3.4
- **状态管理**: Zustand@4.5（轻量级，适合中小规模应用）
- **路由管理**: React Router DOM@6
- **数据持久化**: LocalStorage封装 + Mock API服务层
- **图表库**: Recharts@2.12
- **日期处理**: date-fns@3.6
- **图标库**: Lucide React@0.408
- **表单处理**: React Hook Form@7.51
- **UI组件**: 自定义封装（表格、表单、弹窗、日历等）
- **后端**: 无（纯前端实现，Mock数据模拟）

**设计原则**: 
- 纯前端实现，无需后端服务
- 数据持久化到LocalStorage，支持刷新不丢失
- 模块化解耦，便于后续扩展接入真实后端
- 类型安全，全链路TypeScript

## 3. 路由定义
| 路由路径 | 页面名称 | 权限要求 | 说明 |
|----------|----------|----------|------|
| / | 仪表盘 | 所有角色 | 数据概览、快捷操作 |
| /licenses | 许可证列表 | 所有角色 | 许可证查询、筛选、列表展示 |
| /licenses/new | 新增许可证 | 管理员 | 录入新的许可证信息 |
| /licenses/:id | 许可证详情 | 所有角色 | 查看详情、分配管理、编辑删除 |
| /applications | 授权申请 | 所有角色 | 申请列表、新建申请 |
| /applications/new | 新建申请 | 员工/经理 | 提交软件使用申请 |
| /calendar | 到期日历 | 所有角色 | 月视图日历、批量处理 |
| /analytics | 统计分析 | 管理员/经理 | 使用率报表、成本分析 |
| /import | 批量导入 | 管理员 | CSV/Excel导入许可证 |
| /settings | 系统设置 | 管理员 | 提醒配置、用户管理 |

## 4. 数据层设计（Mock API）

### 4.1 类型定义
```typescript
// 授权方式枚举
type LicenseType = 'per_seat' | 'per_device' | 'enterprise';

// 许可证状态
type LicenseStatus = 'active' | 'expiring_soon' | 'expired';

// 申请状态
type ApplicationStatus = 'pending' | 'approved' | 'rejected';

// 用户角色
type UserRole = 'admin' | 'manager' | 'employee';

// 用户信息
interface User {
  id: string;
  name: string;
  email: string;
  department: string;
  role: UserRole;
  avatar?: string;
}

// 许可证
interface License {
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
}

// 授权分配记录
interface Allocation {
  id: string;
  licenseId: string;
  userId: string;
  assignedAt: string;
  assignedBy: string;
  status: 'active' | 'revoked';
  revokedAt?: string;
}

// 申请记录
interface Application {
  id: string;
  licenseId: string;
  userId: string;
  reason: string;
  status: ApplicationStatus;
  submittedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewComment?: string;
}

// 提醒记录
interface Reminder {
  id: string;
  licenseId: string;
  type: 'expiry_60d' | 'expiry_30d' | 'expiry_7d' | 'expired';
  sentAt: string;
  acknowledged: boolean;
  acknowledgedAt?: string;
}
```

### 4.2 Mock API 服务
```typescript
// 服务接口定义
interface LicenseService {
  // 许可证CRUD
  getLicenses(filters?: LicenseFilter): Promise<License[]>;
  getLicenseById(id: string): Promise<License | null>;
  createLicense(data: Omit<License, 'id' | 'allocatedQuantity' | 'createdAt' | 'updatedAt'>): Promise<License>;
  updateLicense(id: string, data: Partial<License>): Promise<License>;
  deleteLicense(id: string): Promise<void>;
  
  // 授权分配
  allocateLicense(licenseId: string, userId: string, assignedBy: string): Promise<Allocation>;
  revokeAllocation(allocationId: string, revokedBy: string): Promise<void>;
  getAllocations(licenseId: string): Promise<Allocation[]>;
  
  // 申请流程
  submitApplication(data: Omit<Application, 'id' | 'status' | 'submittedAt'>): Promise<Application>;
  reviewApplication(id: string, status: ApplicationStatus, comment: string, reviewedBy: string): Promise<Application>;
  getApplications(filters?: ApplicationFilter): Promise<Application[]>;
  
  // 统计分析
  getUsageStats(): Promise<UsageStats[]>;
  getExpiringLicenses(days: number): Promise<License[]>;
  getCostAnalytics(): Promise<CostData>;
  
  // 批量导入
  batchImportLicenses(data: ImportLicense[]): Promise<ImportResult>;
}
```

## 5. 数据模型

### 5.1 ER图
```mermaid
erDiagram
    USER ||--o{ APPLICATION : submits
    USER ||--o{ ALLOCATION : receives
    USER ||--o{ APPLICATION : reviews
    LICENSE ||--o{ APPLICATION : "requested for"
    LICENSE ||--o{ ALLOCATION : "has"
    LICENSE ||--o{ REMINDER : generates
    
    USER {
        string id PK
        string name
        string email
        string department
        string role
    }
    
    LICENSE {
        string id PK
        string productName
        string version
        string vendor
        int purchaseQuantity
        int allocatedQuantity
        date purchaseDate
        date expiryDate
        string licenseType
        decimal cost
        string purchaseOrder
    }
    
    APPLICATION {
        string id PK
        string licenseId FK
        string userId FK
        string reason
        string status
        date submittedAt
        string reviewedBy FK
        date reviewedAt
        string reviewComment
    }
    
    ALLOCATION {
        string id PK
        string licenseId FK
        string userId FK
        date assignedAt
        string assignedBy
        string status
        date revokedAt
    }
    
    REMINDER {
        string id PK
        string licenseId FK
        string type
        date sentAt
        boolean acknowledged
        date acknowledgedAt
    }
```

### 5.2 初始Mock数据
```typescript
// 预置用户数据
const mockUsers: User[] = [
  { id: 'u1', name: '张管理员', email: 'admin@company.com', department: 'IT部', role: 'admin' },
  { id: 'u2', name: '李经理', email: 'li.manager@company.com', department: '研发部', role: 'manager' },
  { id: 'u3', name: '王开发', email: 'wang.dev@company.com', department: '研发部', role: 'employee' },
  { id: 'u4', name: '赵设计', email: 'zhao.design@company.com', department: '设计部', role: 'employee' },
];

// 预置许可证数据
const mockLicenses: License[] = [
  {
    id: 'l1',
    productName: 'JetBrains All Products Pack',
    version: '2024.x',
    vendor: 'JetBrains',
    purchaseQuantity: 50,
    allocatedQuantity: 38,
    purchaseDate: '2024-01-15',
    expiryDate: '2025-01-15',
    licenseType: 'per_seat',
    cost: 150000,
    purchaseOrder: 'PO-2024-001',
    createdAt: '2024-01-15T00:00:00Z',
    updatedAt: '2024-01-15T00:00:00Z',
  },
  {
    id: 'l2',
    productName: 'Adobe Creative Cloud',
    version: '2024',
    vendor: 'Adobe',
    purchaseQuantity: 20,
    allocatedQuantity: 18,
    purchaseDate: '2024-03-01',
    expiryDate: '2025-03-01',
    licenseType: 'per_seat',
    cost: 96000,
    purchaseOrder: 'PO-2024-015',
    createdAt: '2024-03-01T00:00:00Z',
    updatedAt: '2024-03-01T00:00:00Z',
  },
  {
    id: 'l3',
    productName: 'Microsoft Office 365 E3',
    version: 'E3',
    vendor: 'Microsoft',
    purchaseQuantity: 200,
    allocatedQuantity: 195,
    purchaseDate: '2024-01-01',
    expiryDate: '2024-12-31',
    licenseType: 'per_seat',
    cost: 288000,
    purchaseOrder: 'PO-2023-120',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
  {
    id: 'l4',
    productName: 'AutoCAD',
    version: '2025',
    vendor: 'Autodesk',
    purchaseQuantity: 10,
    allocatedQuantity: 5,
    purchaseDate: '2024-02-20',
    expiryDate: '2025-02-20',
    licenseType: 'per_seat',
    cost: 85000,
    purchaseOrder: 'PO-2024-008',
    createdAt: '2024-02-20T00:00:00Z',
    updatedAt: '2024-02-20T00:00:00Z',
  },
  {
    id: 'l5',
    productName: 'Windows Server 2022',
    version: '2022 Datacenter',
    vendor: 'Microsoft',
    purchaseQuantity: 16,
    allocatedQuantity: 16,
    purchaseDate: '2024-01-10',
    expiryDate: '2026-01-10',
    licenseType: 'per_device',
    cost: 128000,
    purchaseOrder: 'PO-2024-003',
    createdAt: '2024-01-10T00:00:00Z',
    updatedAt: '2024-01-10T00:00:00Z',
  },
  {
    id: 'l6',
    productName: 'Oracle Database Enterprise',
    version: '19c',
    vendor: 'Oracle',
    purchaseQuantity: 1,
    allocatedQuantity: 1,
    purchaseDate: '2023-06-15',
    expiryDate: '2024-08-15',
    licenseType: 'enterprise',
    cost: 500000,
    purchaseOrder: 'PO-2023-089',
    createdAt: '2023-06-15T00:00:00Z',
    updatedAt: '2023-06-15T00:00:00Z',
  },
];
```

## 6. 项目结构
```
src/
├── components/          # 公共组件
│   ├── Layout/         # 布局组件（侧边栏、顶部栏）
│   ├── Table/          # 通用表格组件
│   ├── Form/           # 表单组件
│   ├── Modal/          # 弹窗组件
│   ├── Calendar/       # 日历组件
│   └── Charts/         # 图表组件
├── pages/              # 页面组件
│   ├── Dashboard/
│   ├── Licenses/
│   ├── Applications/
│   ├── Calendar/
│   ├── Analytics/
│   ├── Import/
│   └── Settings/
├── store/              # Zustand状态管理
│   ├── useAuthStore.ts
│   ├── useLicenseStore.ts
│   ├── useApplicationStore.ts
│   └── useUISettingsStore.ts
├── services/           # Mock API服务
│   ├── types.ts
│   ├── mockData.ts
│   ├── licenseService.ts
│   ├── applicationService.ts
│   └── analyticsService.ts
├── hooks/              # 自定义Hooks
│   ├── useExpiryCheck.ts
│   ├── useToast.ts
│   └── usePagination.ts
├── utils/              # 工具函数
│   ├── dateUtils.ts
│   ├── storage.ts
│   ├── validation.ts
│   └── csvParser.ts
├── styles/             # 全局样式
│   └── index.css
├── App.tsx
├── main.tsx
└── vite-env.d.ts
```
