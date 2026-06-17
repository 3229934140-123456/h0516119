import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Shield, Home, ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

interface NotFoundProps {
  type?: '403' | '404';
}

const NotFound: React.FC<NotFoundProps> = ({ type = '404' }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const is403 = type === '403';

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-blue-50 flex items-center justify-center p-4">
      <div className="text-center max-w-md">
        <div className="mb-8">
          <div className={cn(
            'w-32 h-32 mx-auto rounded-full flex items-center justify-center',
            is403 ? 'bg-danger-100' : 'bg-primary-100'
          )}>
            {is403 ? (
              <Shield className="w-16 h-16 text-danger-600" />
            ) : (
              <Shield className="w-16 h-16 text-primary-600" />
            )}
          </div>
        </div>

        <h1 className={cn(
          'text-7xl font-bold mb-4',
          is403 ? 'text-danger-600' : 'text-primary-600'
        )}>
          {type}
        </h1>

        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          {is403 ? '无访问权限' : '页面未找到'}
        </h2>

        <p className="text-gray-500 mb-8">
          {is403
            ? '抱歉，您没有权限访问此页面。请联系系统管理员获取权限。'
            : `抱歉，我们找不到您要访问的页面 "${location.pathname}"。`
          }
        </p>

        <div className="flex items-center justify-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 px-6 py-3 text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            返回上一页
          </button>
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 px-6 py-3 text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors font-medium"
          >
            <Home className="w-4 h-4" />
            返回首页
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
