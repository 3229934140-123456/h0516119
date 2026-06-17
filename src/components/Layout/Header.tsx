import { useState, useRef, useEffect } from 'react';
import { Menu, Bell, ChevronDown, LogOut, User, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/useAuthStore';
import { UserRoleLabels, type UserRole } from '@/services/types';

interface HeaderProps {
  onMenuClick: () => void;
  sidebarCollapsed: boolean;
}

export default function Header({ onMenuClick, sidebarCollapsed }: HeaderProps) {
  const { currentUser, users, switchUser, logout, loading } = useAuthStore();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const roleMenuRef = useRef<HTMLDivElement>(null);

  const unreadNotifications = 3;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
      if (roleMenuRef.current && !roleMenuRef.current.contains(event.target as Node)) {
        setShowRoleMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSwitchUser = async (userId: string) => {
    const user = users.find(u => u.id === userId);
    if (user) {
      await switchUser(user.username, 'password');
    }
    setShowRoleMenu(false);
    setShowUserMenu(false);
  };

  const handleLogout = () => {
    logout();
    setShowUserMenu(false);
  };

  const availableUsers = users.filter((u) => u.id !== currentUser?.id);

  return (
    <header
      className={cn(
        'fixed top-0 right-0 z-30 h-16 bg-white border-b border-gray-200 shadow-sm transition-all duration-300 ease-in-out',
        sidebarCollapsed ? 'lg:left-20' : 'lg:left-64',
        'left-0'
      )}
    >
      <div className="flex h-full items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-4">
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100 hover:text-primary-600 transition-colors"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="hidden sm:block">
            <h2 className="text-lg font-semibold text-gray-800">企业软件许可证管理系统</h2>
            <p className="text-xs text-gray-500">Enterprise Software License Management System</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            className="relative p-2 rounded-lg text-gray-600 hover:bg-gray-100 hover:text-primary-600 transition-colors"
            title="通知"
          >
            <Bell className="h-5 w-5" />
            {unreadNotifications > 0 && (
              <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-danger-500 text-[10px] font-medium text-white animate-pulse-soft">
                {unreadNotifications}
              </span>
            )}
          </button>

          <div className="hidden sm:block h-8 w-px bg-gray-200" />

          <div className="relative" ref={roleMenuRef}>
            <button
              onClick={() => setShowRoleMenu(!showRoleMenu)}
              className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm text-gray-600 hover:bg-gray-100 hover:text-primary-600 transition-colors"
            >
              <Users className="h-4 w-4" />
              <span className="font-medium">{currentUser ? UserRoleLabels[currentUser.role as UserRole] : '角色'}</span>
              <ChevronDown className={cn('h-4 w-4 transition-transform duration-200', showRoleMenu && 'rotate-180')} />
            </button>

            {showRoleMenu && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-1 animate-fade-in z-50">
                <div className="px-3 py-2 border-b border-gray-100">
                  <p className="text-xs font-medium text-gray-500">切换角色</p>
                </div>
                {availableUsers.map((user) => (
                  <button
                    key={user.id}
                    onClick={() => handleSwitchUser(user.id)}
                    disabled={loading}
                    className="w-full px-3 py-2 flex items-center gap-3 hover:bg-gray-50 transition-colors disabled:opacity-50"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-primary-600 text-sm font-semibold">
                      {user.name.charAt(0)}
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-medium text-gray-800">{user.name}</p>
                      <p className="text-xs text-gray-500">{UserRoleLabels[user.role as UserRole]}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative" ref={userMenuRef}>
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-3 p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <div className="hidden sm:block text-right">
                <p className="text-sm font-medium text-gray-800">{currentUser?.name || '用户'}</p>
                <p className="text-xs text-gray-500">{currentUser?.department || '部门'}</p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-600 text-white font-semibold shadow-sm">
                {currentUser?.name.charAt(0) || 'U'}
              </div>
              <ChevronDown
                className={cn(
                  'hidden sm:block h-4 w-4 text-gray-500 transition-transform duration-200',
                  showUserMenu && 'rotate-180'
                )}
              />
            </button>

            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-1 animate-fade-in z-50">
                <div className="px-3 py-2 border-b border-gray-100">
                  <p className="text-sm font-medium text-gray-800">{currentUser?.name}</p>
                  <p className="text-xs text-gray-500">{currentUser?.email}</p>
                </div>
                <button
                  className="w-full px-3 py-2 flex items-center gap-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <User className="h-4 w-4" />
                  <span>个人中心</span>
                </button>
                <div className="border-t border-gray-100 my-1" />
                <button
                  onClick={handleLogout}
                  className="w-full px-3 py-2 flex items-center gap-3 text-sm text-danger-600 hover:bg-danger-50 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  <span>退出登录</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export { Header };
