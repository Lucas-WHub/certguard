import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Shield, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { authApi } from '../api/auth';

export function VerifyEmailPage() {
  const { token } = useParams<{ token: string }>();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('正在验证您的邮箱...');

  useEffect(() => {
    const verifyEmail = async () => {
      if (!token) {
        setStatus('error');
        setMessage('无效的验证链接');
        return;
      }

      try {
        const result = await authApi.verifyEmail(token);
        setStatus('success');
        setMessage(result.message || '邮箱验证成功！');
      } catch (err: any) {
        setStatus('error');
        setMessage(err.response?.data?.message || '邮箱验证失败，请稍后重试');
      }
    };

    verifyEmail();
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md text-center">
        <div className="inline-flex items-center justify-center p-3 bg-blue-600 rounded-xl mb-4">
          <Shield className="w-8 h-8 text-white" />
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
          {status === 'loading' && (
            <>
              <div className="inline-flex items-center justify-center p-4 bg-blue-50 rounded-full mb-4">
                <Loader2 className="w-12 h-12 text-blue-600 animate-spin" />
              </div>
              <h1 className="text-xl font-bold text-slate-900 mb-2">验证中</h1>
              <p className="text-slate-600">{message}</p>
            </>
          )}

          {status === 'success' && (
            <>
              <div className="inline-flex items-center justify-center p-4 bg-green-100 rounded-full mb-4">
                <CheckCircle className="w-12 h-12 text-green-600" />
              </div>
              <h1 className="text-xl font-bold text-slate-900 mb-2">验证成功</h1>
              <p className="text-slate-600 mb-6">{message}</p>
              <Link
                to="/login"
                className="inline-block py-3 px-6 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
              >
                立即登录
              </Link>
            </>
          )}

          {status === 'error' && (
            <>
              <div className="inline-flex items-center justify-center p-4 bg-red-100 rounded-full mb-4">
                <XCircle className="w-12 h-12 text-red-600" />
              </div>
              <h1 className="text-xl font-bold text-slate-900 mb-2">验证失败</h1>
              <p className="text-slate-600 mb-6">{message}</p>
              <Link
                to="/login"
                className="inline-block py-3 px-6 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
              >
                返回登录
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
