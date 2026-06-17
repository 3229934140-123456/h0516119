import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Lock, User, Eye, EyeOff, AlertTriangle,
  KeyRound, Building2, Shield
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/services/types';

const Login: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, users, loading, init, currentUser } = useAuthStore();
  const { showToast } = useToastStore();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<UserRole | ''>('');
  const [loginError, setLoginError] = useState('');

  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
    if (currentUser) {
      const from = (location.state as any)?.from?.pathname || '/';
      navigate(from, { replace: true });
    }
  }, [currentUser, navigate, location.state]);

  const handleQuickLogin = async (user: any) => {
    setLoginError('');
    try {
      const success = await login(user.username, '123456');
      if (success) {
        showToast({
          type: 'success',
          title: '登录成功',
          message: `欢迎回来，${user.name}！`,
        });
        const from = (location.state as any)?.from?.pathname || '/';
        navigate(from, { replace: true });
      } else {
        setLoginError('登录失败，请检查用户名和密码');
      }
    } catch (error) {
      setLoginError('登录失败，请稍后重试');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (!username.trim()) {
      setLoginError('请输入用户名');
      return;
    }
    if (!password.trim()) {
      setLoginError('请输入密码');
      return;
    }

    try {
      const success = await login(username.trim(), password);
      if (success) {
        showToast({
          type: 'success',
          title: '登录成功',
          message: '欢迎回来！',
        });
        const from = (location.state as any)?.from?.pathname || '/';
        navigate(from, { replace: true });
      } else {
        setLoginError('用户名或密码错误');
      }
    } catch (error) {
      setLoginError('登录失败，请稍后重试');
    }
  };

  const filteredUsers = selectedRole
    ? users.filter(u => u.role === selectedRole)
    : users;

  const roleOptions = [
    { value: '', label: '全部角色', icon: Building2 },
    { value: 'admin', label: '系统管理员', icon: Shield },
    { value: 'manager', label: '部门经理', icon: Building2 },
    { value: 'employee', label: '普通员工', icon: User },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-blue-50 flex items-center justify-center p-4">
      <div className="w-full max-w-5xl">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="hidden lg:block">
            <div className="bg-gradient-to-br from-primary-600 to-primary-800 rounded-2xl p-8 text-white shadow-2xl">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-white/20 rounded-xl">
                  <KeyRound className="w-8 h-8" />
                </div>
                <h1 className="text-2xl font-bold">许可证管理系统</h1>
              </div>
              <p className="text-primary-100 mb-8 text-lg">
                一站式企业软件许可证管理平台，实现软件授权全生命周期管理
              </p>

              <div className="space-y-4">
                <div className="flex items-start gap-3 bg-white/10 rounded-lg p-4">
                  <div className="p-2 bg-white/20 rounded-lg">
                    <Shield className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold mb-1">集中管理</h3>
                    <p className="text-sm text-primary-100">统一管理所有软件许可证，避免遗失和浪费</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 bg-white/10 rounded-lg p-4">
                  <div className="p-2 bg-white/20 rounded-lg">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold mb-1">到期预警</h3>
                    <p className="text-sm text-primary-100">提前60天自动提醒，避免业务中断</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 bg-white/10 rounded-lg p-4">
                  <div className="p-2 bg-white/20 rounded-lg">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold mb-1">成本优化</h3>
                    <p className="text-sm text-primary-100">识别闲置授权，降低采购成本</p>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-white/20">
                <p className="text-sm text-primary-200">
                  预置演示账号密码均为：<span className="font-mono font-bold text-white">123456</span>
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
            <div className="lg:hidden text-center mb-8">
              <div className="inline-flex items-center gap-2 mb-2">
                <div className="p-2 bg-primary-100 rounded-lg">
                  <KeyRound className="w-6 h-6 text-primary-600" />
                </div>
                <h1 className="text-xl font-bold text-gray-900">许可证管理系统</h1>
              </div>
            </div>

            <h2 className="text-2xl font-bold text-gray-900 mb-2">登录账号</h2>
            <p className="text-gray-500 mb-6">请输入您的账号信息登录系统</p>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  用户名
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="请输入用户名"
                    className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  密码
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="请输入密码"
                    className="w-full pl-10 pr-12 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {loginError && (
                <div className="flex items-center gap-2 p-3 bg-danger-50 border border-danger-200 rounded-lg text-danger-700 text-sm">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className={cn(
                  'w-full py-3 px-4 bg-primary-600 text-white font-medium rounded-lg transition-all hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2',
                  loading && 'opacity-50 cursor-not-allowed'
                )}
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    登录中...
                  </span>
                ) : (
                  '登录'
                )}
              </button>
            </form>

            <div className="my-6 flex items-center">
              <div className="flex-1 border-t border-gray-200" />
              <span className="px-4 text-sm text-gray-500">或选择角色快速登录</span>
              <div className="flex-1 border-t border-gray-200" />
            </div>

            <div className="mb-4">
              <div className="flex gap-2">
                {roleOptions.map((option) => {
                  const Icon = option.icon;
                  return (
                    <button
                      key={option.value}
                      onClick={() => setSelectedRole(option.value as UserRole | '')}
                      className={cn(
                        'flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all',
                        selectedRole === option.value
                          ? 'bg-primary-100 text-primary-700 border border-primary-200'
                          : 'bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100'
                      )}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {filteredUsers.map((user) => (
                <button
                  key={user.id}
                  onClick={() => handleQuickLogin(user)}
                  disabled={loading}
                  className="w-full flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:bg-primary-50 hover:border-primary-200 transition-all text-left group"
                >
                  <div className={cn(
                    'w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0',
                    user.role === 'admin' ? 'bg-purple-100' :
                    user.role === 'manager' ? 'bg-blue-100' : 'bg-gray-100'
                  )}>
                    <User className={cn(
                      'w-5 h-5',
                      user.role === 'admin' ? 'text-purple-600' :
                      user.role === 'manager' ? 'text-blue-600' : 'text-gray-600'
                    )} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">{user.name}</p>
                    <p className="text-xs text-gray-500 truncate">
                      @{user.username} · {user.department}
                    </p>
                  </div>
                  <span className={cn(
                    'px-2 py-0.5 text-xs font-medium rounded-full flex-shrink-0',
                    user.role === 'admin' ? 'bg-purple-100 text-purple-700' :
                    user.role === 'manager' ? 'bg-blue-100 text-blue-700' :
                    'bg-gray-100 text-gray-700'
                  )}>
                    {user.role === 'admin' ? '管理员' : user.role === 'manager' ? '经理' : '员工'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
