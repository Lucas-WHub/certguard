import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle, CheckCircle } from 'lucide-react';
import { useAuthStore } from '../store/auth';
import { Logo } from '../components/Logo';

export function RegisterPage() {
  const { register, isLoading, error, clearError } = useAuthStore();
  
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [success, setSuccess] = useState(false);
  const [validationError, setValidationError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setValidationError('');

    // 验证密码匹配
    if (password !== confirmPassword) {
      setValidationError('两次输入的密码不一致');
      return;
    }

    // 验证密码强度
    if (password.length < 8) {
      setValidationError('密码长度至少为8个字符');
      return;
    }

    if (!agreed) {
      setValidationError('请同意服务条款和隐私政策');
      return;
    }

    try {
      await register({ email, username, password });
      // 注册成功后显示邮箱验证提示
      setSuccess(true);
    } catch (err) {
      // 错误已在 store 中处理
    }
  };

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-gradient-to-br from-slate-50 to-blue-50">
        <div className="w-full max-w-md text-center scale-in">
          <div className="inline-flex items-center justify-center p-4 bg-gradient-to-br from-green-100 to-emerald-100 rounded-2xl mb-6">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-3">注册成功！</h1>
          <p className="text-slate-600 mb-8">
            我们已向 <strong className="text-slate-900">{email}</strong> 发送了一封验证邮件，请查收并点击链接完成邮箱验证。
          </p>
          <Link
            to="/login"
            className="inline-block py-3 px-8 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-blue-600/25"
          >
            返回登录
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      {/* Left side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-900 via-blue-800 to-cyan-700 relative overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute inset-0">
          <div className="absolute top-1/4 -left-20 w-80 h-80 bg-blue-500/20 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-cyan-400/20 rounded-full blur-3xl" />
        </div>
        
        {/* Grid pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:50px_50px]" />
        
        <div className="relative z-10 flex flex-col justify-center items-center w-full px-12">
          <Logo size="xl" showText={true} className="mb-8" />
          <h2 className="text-3xl font-bold text-white text-center mb-4">
            保护您的网站安全
          </h2>
          <p className="text-blue-200 text-center text-lg max-w-md">
            立即注册，开始监控您的 SSL 证书
          </p>
          
          {/* Feature highlights */}
          <div className="mt-12 space-y-4">
            {[
              '免费 SSL 证书监控',
              '30 天到期预警',
              '邮件+WebHook 通知',
              '多域名管理'
            ].map((feature, i) => (
              <div key={i} className="flex items-center gap-3 text-blue-100">
                <div className="w-5 h-5 rounded-full bg-cyan-400/20 flex items-center justify-center">
                  <CheckCircle className="w-3 h-3 text-cyan-300" />
                </div>
                <span>{feature}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      
      {/* Right side - Register Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-12 bg-white">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden text-center mb-8">
            <Logo size="lg" showText={true} className="justify-center" />
          </div>

          {/* Form Header */}
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-slate-900">创建账户</h1>
            <p className="text-slate-500 mt-2">开始使用 CertGuard</p>
          </div>

          {/* Error Alert */}
          {(error || validationError) && (
            <div className="mb-6 p-4 bg-gradient-to-r from-red-50 to-rose-50 border border-red-200 rounded-xl flex items-start gap-3 text-red-700">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <span className="text-sm">{error || validationError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="email" className="block text-sm font-semibold text-slate-700">
                邮箱地址
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-4 py-3.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all duration-200 input-glow bg-slate-50/50"
                placeholder="your@email.com"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="username" className="block text-sm font-semibold text-slate-700">
                用户名
              </label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full px-4 py-3.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all duration-200 input-glow bg-slate-50/50"
                placeholder="输入用户名"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="password" className="block text-sm font-semibold text-slate-700">
                密码
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full px-4 py-3.5 pr-14 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all duration-200 input-glow bg-slate-50/50"
                  placeholder="至少8个字符"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-1"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="confirmPassword" className="block text-sm font-semibold text-slate-700">
                确认密码
              </label>
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className="w-full px-4 py-3.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all duration-200 input-glow bg-slate-50/50"
                placeholder="再次输入密码"
              />
            </div>

            <div className="flex items-start pt-2">
              <input
                id="agreed"
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="w-4 h-4 mt-1 rounded border-slate-300 text-blue-600 focus:ring-blue-500 focus:ring-offset-2"
              />
              <label htmlFor="agreed" className="ml-2 text-sm text-slate-600">
                我已阅读并同意{' '}
                <a href="#" className="text-blue-600 hover:underline font-medium">服务条款</a>
                {' '}和{' '}
                <a href="#" className="text-blue-600 hover:underline font-medium">隐私政策</a>
              </label>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-4 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white font-semibold rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 btn-glow btn-press mt-6"
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  注册中...
                </>
              ) : (
                '创建账户'
              )}
            </button>
          </form>

          <div className="mt-8 text-center">
            <span className="text-slate-500">已有账户？</span>{' '}
            <Link 
              to="/login" 
              className="text-blue-600 hover:text-blue-700 font-semibold transition-colors"
            >
              立即登录
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
