import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  Save, 
  Loader2, 
  AlertCircle,
  Mail,
  Calendar,
  Shield,
  ToggleLeft,
  ToggleRight
} from 'lucide-react';
import { userApi } from '../../api/auth';
import { useAuthStore } from '../../store/auth';
import type { User, UserRole } from '../../types/user';

export function AdminUserEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user: currentUser } = useAuthStore();
  
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  
  const [username, setUsername] = useState('');
  const [role, setRole] = useState<UserRole>('user');
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      if (!id) return;
      
      setLoading(true);
      try {
        const data = await userApi.get(id);
        setUser(data);
        setUsername(data.username);
        setRole(data.role);
        setIsActive(data.isActive);
      } catch (err) {
        setError('加载用户信息失败');
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;

    // 不能修改自己的管理员角色
    if (id === currentUser?.id && role !== user?.role) {
      setError('不能修改自己的管理员角色');
      return;
    }

    setSaving(true);
    setError('');

    try {
      await userApi.update(id, {
        username,
        role,
        isActive,
      });
      navigate('/admin/users');
    } catch (err: any) {
      setError(err.response?.data?.message || '保存失败，请稍后重试');
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <p className="text-slate-600">用户不存在</p>
        <Link to="/admin/users" className="text-blue-600 hover:underline mt-2 inline-block">
          返回用户列表
        </Link>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <Link
          to="/admin/users"
          className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-4 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          返回用户列表
        </Link>
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-900">编辑用户</h1>
          {id === currentUser?.id && (
            <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">
              当前用户
            </span>
          )}
        </div>
      </div>

      <div className="max-w-2xl">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3 text-red-700">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span className="text-sm">{error}</span>
          </div>
        )}

        {/* User Info */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 mb-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">用户信息</h2>
          
          <div className="grid gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                <span className="text-blue-600 font-medium text-lg">
                  {user.username.charAt(0).toUpperCase()}
                </span>
              </div>
              <div>
                <div className="font-medium text-slate-900">{user.username}</div>
                <div className="text-sm text-slate-500 flex items-center gap-1">
                  <Mail className="w-3 h-3" />
                  {user.email}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-100">
              <div>
                <div className="text-sm text-slate-500">邮箱状态</div>
                <div className="font-medium">
                  {user.emailVerified ? (
                    <span className="text-green-600">已验证</span>
                  ) : (
                    <span className="text-yellow-600">未验证</span>
                  )}
                </div>
              </div>
              <div>
                <div className="text-sm text-slate-500">注册时间</div>
                <div className="font-medium flex items-center gap-1">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  {formatDate(user.createdAt)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Edit Form */}
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-6">修改设置</h2>
          
          <div className="space-y-6">
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-slate-700 mb-2">
                用户名
              </label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition"
              />
            </div>

            <div>
              <label htmlFor="role" className="block text-sm font-medium text-slate-700 mb-2">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4" />
                  用户角色
                </div>
              </label>
              <select
                id="role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                disabled={id === currentUser?.id}
                className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="user">普通用户</option>
                <option value="admin">管理员</option>
              </select>
              {id === currentUser?.id && (
                <p className="text-sm text-slate-500 mt-1">不能修改自己的管理员角色</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                账户状态
              </label>
              <button
                type="button"
                onClick={() => setIsActive(!isActive)}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg border transition-colors ${
                  isActive 
                    ? 'border-green-200 bg-green-50 text-green-700' 
                    : 'border-red-200 bg-red-50 text-red-700'
                }`}
              >
                {isActive ? (
                  <>
                    <ToggleRight className="w-6 h-6" />
                    <span className="font-medium">启用</span>
                  </>
                ) : (
                  <>
                    <ToggleLeft className="w-6 h-6" />
                    <span className="font-medium">禁用</span>
                  </>
                )}
              </button>
              <p className="text-sm text-slate-500 mt-2">
                禁用后该用户将无法登录系统
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-slate-200">
            <Link
              to="/admin/users"
              className="px-6 py-3 text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              取消
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {saving ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  保存中...
                </>
              ) : (
                <>
                  <Save className="w-5 h-5" />
                  保存
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
