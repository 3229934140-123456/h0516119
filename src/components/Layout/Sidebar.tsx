import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Key,
  FileText,
  Calendar,
  BarChart3,
  Upload,
  Settings,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/useAuthStore';
import { UserRoleLabels } from '@/services/types';

interface NavItem {
  path: string;
  label: string;
  icon: typeof LayoutDashboard;
  allowedRoles?: string[];
}

const navItems: NavItem[] = [
  { path: '/', label: '仪表盘', icon: LayoutDashboard },
  { path: '/licenses', label: '许可证管理', icon: Key },
  { path: '/applications', label: '授权申请', icon: FileText },
  { path: '/calendar', label: '到期日历', icon: Calendar },
  { path: '/analytics', label: '统计分析', icon: BarChart3 },
  { path: '/import', label: '批量导入', icon: Upload, allowedRoles: ['admin', 'manager'] },
  { path: '/settings', label: '系统设置', icon: Settings, allowedRoles: ['admin'] },
];

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

export default function Sidebar({ collapsed, onToggle, mobileOpen, onMobileClose }: SidebarProps) {
  const location = useLocation();
  const { currentUser } = useAuthStore();

  const filteredNavItems = navItems.filter((item) => {
    if (!item.allowedRoles) return true;
    if (!currentUser) return false;
    return item.allowedRoles.includes(currentUser.role);
  });

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-primary-600">
      <div className="flex h-16 items-center justify-between px-4 border-b border-primary-500/30">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-400 shadow-lg">
            <Key className="h-6 w-6 text-white" />
          </div>
          {!collapsed && (
            <div className="animate-fade-in">
              <h1 className="text-lg font-bold text-white">许可证管理</h1>
              <p className="text-xs text-primary-200">Enterprise License Manager</p>
            </div>
          )}
        </div>
        <button
          onClick={onMobileClose}
          className="lg:hidden p-2 rounded-lg text-primary-200 hover:bg-primary-500/50 hover:text-white transition-colors"
        >
          <X className="h-5 w-5" />
        </button>
        <button
          onClick={onToggle}
          className="hidden lg:flex p-2 rounded-lg text-primary-200 hover:bg-primary-500/50 hover:text-white transition-colors"
        >
          {collapsed ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
        </button>
      </div>

      {currentUser && !collapsed && (
        <div className="p-4 border-b border-primary-500/30">
          <div className="flex items-center gap-3 p-3 rounded-lg bg-primary-500/30">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-400 text-white font-semibold">
              {currentUser.name.charAt(0)}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-white truncate">{currentUser.name}</p>
              <p className="text-xs text-primary-200 truncate">{UserRoleLabels[currentUser.role]}</p>
            </div>
          </div>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {filteredNavItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onMobileClose}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200',
                active
                  ? 'bg-white text-primary-600 shadow-md'
                  : 'text-primary-100 hover:bg-primary-500/50 hover:text-white',
                collapsed && 'justify-center px-0'
              )}
              title={collapsed ? item.label : undefined}
            >
              <Icon className={cn('h-5 w-5 flex-shrink-0', active ? 'text-primary-600' : 'text-primary-100')} />
              {!collapsed && <span className="animate-fade-in">{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      {!collapsed && (
        <div className="p-4 border-t border-primary-500/30">
          <div className="p-3 rounded-lg bg-primary-500/30">
            <p className="text-xs text-primary-200">© 2026 企业许可证管理系统</p>
            <p className="text-xs text-primary-300/70 mt-1">v1.0.0</p>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside
        className={cn(
          'hidden lg:block fixed left-0 top-0 z-40 h-screen transition-all duration-300 ease-in-out',
          collapsed ? 'w-20' : 'w-64'
        )}
      >
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fade-in"
            onClick={onMobileClose}
          />
          <aside className="absolute left-0 top-0 h-full w-64 animate-slide-in">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}

export { Sidebar };
