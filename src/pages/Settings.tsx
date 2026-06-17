import React, { useState } from 'react';
import {
  Settings as SettingsIcon, Bell, Shield, Database, User, Mail,
  Save, RefreshCw, Trash2, Download, Upload,
  CheckCircle, AlertTriangle, Clock, ChevronDown,
  Eye, EyeOff
} from 'lucide-react';
import { ConfirmDialog } from '@/components/ConfirmDialog/ConfirmDialog';
import { useToastStore } from '@/store/useToastStore';
import { useAuthStore } from '@/store/useAuthStore';
import { storage } from '@/utils/storage';
import { cn } from '@/lib/utils';

interface SettingsData {
  reminderDays: number;
  reminderEnabled: boolean;
  emailNotifications: boolean;
  autoRenewReminder: boolean;
  lowUsageThreshold: number;
  currency: string;
  dateFormat: string;
  language: string;
  pageSize: number;
  defaultView: 'list' | 'grid';
}

const Settings: React.FC = () => {
  const { showToast } = useToastStore();
  const { currentUser, logout } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'general' | 'notifications' | 'security' | 'data'>('general');
  const [showConfirm, setShowConfirm] = useState(false);
  const [confirmType, setConfirmType] = useState<'reset' | 'clear' | 'export'>('reset');
  const [showApiKey, setShowApiKey] = useState(false);
  const [settings, setSettings] = useState<SettingsData>({
    reminderDays: 60,
    reminderEnabled: true,
    emailNotifications: true,
    autoRenewReminder: true,
    lowUsageThreshold: 60,
    currency: 'CNY',
    dateFormat: 'YYYY-MM-DD',
    language: 'zh-CN',
    pageSize: 20,
    defaultView: 'list'
  });

  const tabs = [
    { id: 'general', label: '通用设置', icon: SettingsIcon },
    { id: 'notifications', label: '通知设置', icon: Bell },
    { id: 'security', label: '安全设置', icon: Shield },
    { id: 'data', label: '数据管理', icon: Database },
  ] as const;

  const handleSettingChange = (key: keyof SettingsData, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    showToast({
      type: 'success',
      title: '设置已保存',
      message: '您的设置已成功保存',
    });
  };

  const handleReset = () => {
    setSettings({
      reminderDays: 60,
      reminderEnabled: true,
      emailNotifications: true,
      autoRenewReminder: true,
      lowUsageThreshold: 60,
      currency: 'CNY',
      dateFormat: 'YYYY-MM-DD',
      language: 'zh-CN',
      pageSize: 20,
      defaultView: 'list'
    });
    showToast({
      type: 'info',
      title: '已重置为默认值',
      message: '所有设置已恢复为默认值',
    });
  };

  const handleExportData = () => {
    const data = {
      licenses: storage.get('licenses', []),
      allocations: storage.get('allocations', []),
      applications: storage.get('applications', []),
      settings: settings,
      exportedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `license-management-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast({
      type: 'success',
      title: '导出成功',
      message: '数据已成功导出',
    });
  };

  const handleClearData = () => {
    storage.clear();
    showToast({
      type: 'warning',
      title: '数据已清除',
      message: '所有数据已清除，请刷新页面',
    });
    setTimeout(() => {
      logout();
      window.location.reload();
    }, 1500);
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.licenses) storage.set('licenses', data.licenses);
        if (data.allocations) storage.set('allocations', data.allocations);
        if (data.applications) storage.set('applications', data.applications);
        if (data.settings) setSettings(data.settings);

        showToast({
          type: 'success',
          title: '导入成功',
          message: '数据已成功导入，请刷新页面',
        });
        setTimeout(() => window.location.reload(), 1500);
      } catch (error) {
        showToast({
          type: 'error',
          title: '导入失败',
          message: '无效的数据文件格式',
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmAction = () => {
    if (confirmType === 'reset') {
      handleReset();
    } else if (confirmType === 'clear') {
      handleClearData();
    } else if (confirmType === 'export') {
      handleExportData();
    }
    setShowConfirm(false);
  };

  const openConfirm = (type: typeof confirmType) => {
    setConfirmType(type);
    setShowConfirm(true);
  };

  const SettingRow = ({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) => (
    <div className="flex items-start justify-between py-4 border-b border-gray-100 last:border-0">
      <div className="flex-1 pr-8">
        <p className="font-medium text-gray-900">{label}</p>
        {description && <p className="text-sm text-gray-500 mt-1">{description}</p>}
      </div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  );

  const ToggleSwitch = ({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) => (
    <button
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
        checked ? 'bg-primary-600' : 'bg-gray-300'
      )}
    >
      <span
        className={cn(
          'inline-block h-4 w-4 transform rounded-full bg-white transition-transform',
          checked ? 'translate-x-6' : 'translate-x-1'
        )}
      />
    </button>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
            <SettingsIcon className="w-8 h-8 text-primary-600" />
            系统设置
          </h1>
          <p className="mt-1 text-gray-500">管理系统配置、通知偏好、安全设置和数据</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => openConfirm('reset')}
            className="px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            重置默认
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            保存设置
          </button>
        </div>
      </div>

      {currentUser && (
        <div className="bg-gradient-to-r from-primary-50 to-blue-50 rounded-xl p-6 border border-primary-100">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-primary-100 flex items-center justify-center">
              <User className="w-8 h-8 text-primary-600" />
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-semibold text-gray-900">{currentUser.name}</h2>
              <p className="text-sm text-gray-500">{currentUser.email}</p>
              <div className="flex items-center gap-2 mt-2">
                <span className={cn(
                  'px-2 py-0.5 text-xs font-medium rounded-full',
                  currentUser.role === 'admin' ? 'bg-purple-100 text-purple-700' :
                  currentUser.role === 'manager' ? 'bg-blue-100 text-blue-700' :
                  'bg-gray-100 text-gray-700'
                )}>
                  {currentUser.role === 'admin' ? '系统管理员' : currentUser.role === 'manager' ? '部门经理' : '普通员工'}
                </span>
                <span className="text-xs text-gray-500">所属部门：{currentUser.department}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="flex border-b border-gray-100">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors',
                activeTab === tab.id
                  ? 'border-primary-500 text-primary-600 bg-primary-50/30'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              )}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {activeTab === 'general' && (
            <div className="max-w-2xl">
              <SettingRow
                label="到期提醒天数"
                description="许可证到期前多少天开始提醒，默认60天"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    max="365"
                    value={settings.reminderDays}
                    onChange={(e) => handleSettingChange('reminderDays', parseInt(e.target.value) || 60)}
                    className="w-20 px-3 py-2 border border-gray-200 rounded-lg text-center focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                  <span className="text-gray-500 text-sm">天</span>
                </div>
              </SettingRow>

              <SettingRow
                label="闲置使用率阈值"
                description="使用率低于该百分比时标记为闲置，用于续期建议"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min="30"
                    max="80"
                    step="5"
                    value={settings.lowUsageThreshold}
                    onChange={(e) => handleSettingChange('lowUsageThreshold', parseInt(e.target.value))}
                    className="w-40"
                  />
                  <span className="text-primary-600 font-semibold w-12 text-right">{settings.lowUsageThreshold}%</span>
                </div>
              </SettingRow>

              <SettingRow
                label="货币单位"
                description="系统中金额显示使用的货币单位"
              >
                <div className="relative">
                  <select
                    value={settings.currency}
                    onChange={(e) => handleSettingChange('currency', e.target.value)}
                    className="appearance-none px-4 py-2 pr-10 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="CNY">人民币 (CNY)</option>
                    <option value="USD">美元 (USD)</option>
                    <option value="EUR">欧元 (EUR)</option>
                    <option value="JPY">日元 (JPY)</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
              </SettingRow>

              <SettingRow
                label="日期格式"
                description="系统中日期显示的格式"
              >
                <div className="relative">
                  <select
                    value={settings.dateFormat}
                    onChange={(e) => handleSettingChange('dateFormat', e.target.value)}
                    className="appearance-none px-4 py-2 pr-10 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                    <option value="YYYY/MM/DD">YYYY/MM/DD</option>
                    <option value="DD-MM-YYYY">DD-MM-YYYY</option>
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
              </SettingRow>

              <SettingRow
                label="语言"
                description="系统界面语言"
              >
                <div className="relative">
                  <select
                    value={settings.language}
                    onChange={(e) => handleSettingChange('language', e.target.value)}
                    className="appearance-none px-4 py-2 pr-10 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="zh-CN">简体中文</option>
                    <option value="zh-TW">繁體中文</option>
                    <option value="en-US">English</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
              </SettingRow>

              <SettingRow
                label="列表每页显示条数"
                description="数据列表每页显示的记录数量"
              >
                <div className="relative">
                  <select
                    value={settings.pageSize}
                    onChange={(e) => handleSettingChange('pageSize', parseInt(e.target.value))}
                    className="appearance-none px-4 py-2 pr-10 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value={10}>10 条</option>
                    <option value={20}>20 条</option>
                    <option value={50}>50 条</option>
                    <option value={100}>100 条</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
              </SettingRow>

              <SettingRow
                label="默认视图"
                description="许可证列表的默认显示方式"
              >
                <div className="flex gap-2">
                  <button
                    onClick={() => handleSettingChange('defaultView', 'list')}
                    className={cn(
                      'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                      settings.defaultView === 'list'
                        ? 'bg-primary-100 text-primary-700 border border-primary-200'
                        : 'bg-gray-100 text-gray-600 border border-gray-200 hover:bg-gray-200'
                    )}
                  >
                    列表视图
                  </button>
                  <button
                    onClick={() => handleSettingChange('defaultView', 'grid')}
                    className={cn(
                      'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                      settings.defaultView === 'grid'
                        ? 'bg-primary-100 text-primary-700 border border-primary-200'
                        : 'bg-gray-100 text-gray-600 border border-gray-200 hover:bg-gray-200'
                    )}
                  >
                    卡片视图
                  </button>
                </div>
              </SettingRow>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="max-w-2xl">
              <SettingRow
                label="启用到期提醒"
                description="开启后将在许可证到期前显示提醒"
              >
                <ToggleSwitch
                  checked={settings.reminderEnabled}
                  onChange={(v) => handleSettingChange('reminderEnabled', v)}
                />
              </SettingRow>

              <SettingRow
                label="邮件通知"
                description="开启后将通过邮件发送重要通知"
              >
                <ToggleSwitch
                  checked={settings.emailNotifications}
                  onChange={(v) => handleSettingChange('emailNotifications', v)}
                />
              </SettingRow>

              <SettingRow
                label="自动续期提醒"
                description="开启后将在许可证到期前自动发送续期提醒邮件"
              >
                <ToggleSwitch
                  checked={settings.autoRenewReminder}
                  onChange={(v) => handleSettingChange('autoRenewReminder', v)}
                />
              </SettingRow>

              <div className="py-4 border-b border-gray-100">
                <p className="font-medium text-gray-900 mb-2">通知渠道</p>
                <p className="text-sm text-gray-500 mb-4">选择接收通知的方式</p>
                <div className="space-y-3">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" checked className="w-4 h-4 text-primary-600 rounded" />
                    <span className="text-gray-700">站内通知</span>
                    <CheckCircle className="w-4 h-4 text-success-500" />
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" checked className="w-4 h-4 text-primary-600 rounded" />
                    <span className="text-gray-700">邮件通知</span>
                    <CheckCircle className="w-4 h-4 text-success-500" />
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" className="w-4 h-4 text-primary-600 rounded" />
                    <span className="text-gray-700">短信通知</span>
                    <span className="text-xs text-gray-400">(需配置短信服务)</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" className="w-4 h-4 text-primary-600 rounded" />
                    <span className="text-gray-700">企业微信/钉钉</span>
                    <span className="text-xs text-gray-400">(需配置Webhook)</span>
                  </label>
                </div>
              </div>

              <div className="py-4 border-b border-gray-100">
                <p className="font-medium text-gray-900 mb-2">通知频率</p>
                <p className="text-sm text-gray-500 mb-4">设置不同紧急程度的提醒频率</p>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-danger-500" />
                      <span className="text-gray-700">7天内到期</span>
                    </div>
                    <select className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500">
                      <option>每天提醒</option>
                      <option>每2天提醒</option>
                      <option>每周提醒</option>
                    </select>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-warning-500" />
                      <span className="text-gray-700">30天内到期</span>
                    </div>
                    <select className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500">
                      <option>每周提醒</option>
                      <option>每2周提醒</option>
                      <option>每月提醒</option>
                    </select>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-primary-500" />
                      <span className="text-gray-700">60天内到期</span>
                    </div>
                    <select className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500">
                      <option>每月提醒</option>
                      <option>每2周提醒</option>
                      <option>每周提醒</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="max-w-2xl">
              <SettingRow
                label="修改密码"
                description="定期更改密码以保护账户安全"
              >
                <button className="px-4 py-2 text-sm font-medium text-primary-600 bg-primary-50 border border-primary-200 rounded-lg hover:bg-primary-100 transition-colors">
                  修改密码
                </button>
              </SettingRow>

              <SettingRow
                label="两步验证"
                description="开启两步验证增强账户安全性"
              >
                <ToggleSwitch checked={false} onChange={() => {}} />
              </SettingRow>

              <SettingRow
                label="会话超时"
                description="无操作后自动登出的时间"
              >
                <div className="relative">
                  <select className="appearance-none px-4 py-2 pr-10 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500">
                    <option>30 分钟</option>
                    <option>1 小时</option>
                    <option>2 小时</option>
                    <option>4 小时</option>
                    <option>永不超时</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
              </SettingRow>

              <div className="py-4 border-b border-gray-100">
                <p className="font-medium text-gray-900 mb-2">API 密钥</p>
                <p className="text-sm text-gray-500 mb-4">用于系统集成的 API 密钥，请妥善保管</p>
                <div className="flex gap-3">
                  <div className="flex-1 flex items-center gap-2 px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg font-mono text-sm">
                    {showApiKey ? 'sk-lm-2024-abc123def456ghi789jkl012' : '••••••••••••••••••••••••••••••••'}
                    <button
                      onClick={() => setShowApiKey(!showApiKey)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <button className="px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                    重新生成
                  </button>
                </div>
              </div>

              <div className="py-4 border-b border-gray-100">
                <p className="font-medium text-gray-900 mb-2">登录设备</p>
                <p className="text-sm text-gray-500 mb-4">管理当前已登录的设备</p>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-primary-100 rounded">
                        <User className="w-4 h-4 text-primary-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">当前设备 - Windows / Chrome</p>
                        <p className="text-xs text-gray-500">IP: 192.168.1.100 · 刚刚登录</p>
                      </div>
                    </div>
                    <span className="px-2 py-1 text-xs font-medium text-success-700 bg-success-100 rounded-full">当前</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-gray-200 rounded">
                        <User className="w-4 h-4 text-gray-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">MacOS / Safari</p>
                        <p className="text-xs text-gray-500">IP: 192.168.1.101 · 2天前登录</p>
                      </div>
                    </div>
                    <button className="text-sm text-danger-600 hover:text-danger-700">移除</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'data' && (
            <div className="max-w-2xl">
              <SettingRow
                label="导出所有数据"
                description="导出所有许可证、分配记录和申请数据为JSON文件备份"
              >
                <button
                  onClick={() => openConfirm('export')}
                  className="px-4 py-2 text-sm font-medium text-primary-600 bg-primary-50 border border-primary-200 rounded-lg hover:bg-primary-100 transition-colors flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  导出数据
                </button>
              </SettingRow>

              <SettingRow
                label="导入数据"
                description="从备份文件导入数据（将覆盖现有数据）"
              >
                <label className="px-4 py-2 text-sm font-medium text-primary-600 bg-primary-50 border border-primary-200 rounded-lg hover:bg-primary-100 transition-colors cursor-pointer flex items-center gap-2">
                  <Upload className="w-4 h-4" />
                  选择文件
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleImportData}
                    className="hidden"
                  />
                </label>
              </SettingRow>

              <div className="py-4 border-b border-gray-100">
                <p className="font-medium text-gray-900 mb-2">数据统计</p>
                <p className="text-sm text-gray-500 mb-4">当前系统中的数据统计</p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-2xl font-bold text-gray-900">
                      {storage.get('licenses', []).length}
                    </p>
                    <p className="text-sm text-gray-500">许可证记录</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-2xl font-bold text-gray-900">
                      {storage.get('allocations', []).length}
                    </p>
                    <p className="text-sm text-gray-500">分配记录</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-2xl font-bold text-gray-900">
                      {storage.get('applications', []).length}
                    </p>
                    <p className="text-sm text-gray-500">申请记录</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-2xl font-bold text-gray-900">
                      {storage.get('reminders', []).length}
                    </p>
                    <p className="text-sm text-gray-500">提醒记录</p>
                  </div>
                </div>
              </div>

              <div className="py-4 border-b border-gray-100">
                <p className="font-medium text-gray-900 mb-2">数据清理</p>
                <p className="text-sm text-gray-500 mb-4">清理过期数据或重置所有数据</p>
                <div className="space-y-3">
                  <button className="w-full flex items-center justify-between px-4 py-3 bg-warning-50 border border-warning-200 rounded-lg hover:bg-warning-100 transition-colors">
                    <div className="flex items-center gap-3">
                      <Trash2 className="w-5 h-5 text-warning-600" />
                      <div className="text-left">
                        <p className="font-medium text-warning-900">清理过期数据</p>
                        <p className="text-sm text-warning-700">清除已过期超过1年的许可证记录</p>
                      </div>
                    </div>
                    <ChevronDown className="w-5 h-5 text-warning-600 rotate-0" />
                  </button>
                  <button
                    onClick={() => openConfirm('clear')}
                    className="w-full flex items-center justify-between px-4 py-3 bg-danger-50 border border-danger-200 rounded-lg hover:bg-danger-100 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <Trash2 className="w-5 h-5 text-danger-600" />
                      <div className="text-left">
                        <p className="font-medium text-danger-900">重置所有数据</p>
                        <p className="text-sm text-danger-700">清除所有数据并恢复到初始状态</p>
                      </div>
                    </div>
                    <ChevronDown className="w-5 h-5 text-danger-600 rotate-0" />
                  </button>
                </div>
              </div>

              <SettingRow
                label="CSV 批量导入模板"
                description="下载批量导入许可证使用的CSV模板文件"
              >
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    const template = '产品名,版本,供应商,购买数量,到期日,授权方式,采购金额,订单号\n示例软件,1.0,示例公司,10,2025-12-31,per_seat,10000,PO-2024-001\n备注：授权方式可选值 per_seat(按座位), per_device(按设备), enterprise(企业授权)';
                    const blob = new Blob(['\ufeff' + template], { type: 'text/csv;charset=utf-8;' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'license-import-template.csv';
                    a.click();
                    URL.revokeObjectURL(url);
                    showToast({
                      type: 'success',
                      title: '下载成功',
                      message: '模板文件已下载',
                    });
                  }}
                  className="px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  下载模板
                </a>
              </SettingRow>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleConfirmAction}
        title={
          confirmType === 'reset' ? '重置设置' :
          confirmType === 'clear' ? '清除所有数据' : '导出数据'
        }
        message={
          confirmType === 'reset'
            ? '确定要将所有设置恢复为默认值吗？'
            : confirmType === 'clear'
            ? '确定要清除所有数据吗？此操作不可恢复！'
            : '确定要导出所有数据吗？'
        }
        confirmText={
          confirmType === 'reset' ? '重置' :
          confirmType === 'clear' ? '清除' : '导出'
        }
        variant={confirmType === 'clear' ? 'danger' : confirmType === 'reset' ? 'warning' : 'info'}
      />
    </div>
  );
};

export default Settings;
