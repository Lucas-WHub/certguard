import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { CertificateCard } from '../components/CertificateCard';
import { StatusBadge } from '../components/StatusBadge';
import { useDomainStore } from '../store/domainStore';
import type { Domain } from '../types';
import { AlertTriangle, CheckCircle, TrendingUp, Activity } from 'lucide-react';

export function DashboardPage() {
  const navigate = useNavigate();
  const { stats, fetchStats, fetchExpiringDomains } = useDomainStore();
  const [expiringDomains, setExpiringDomains] = useState<Domain[]>([]);
  
  useEffect(() => {
    fetchStats();
    fetchExpiringDomains(30).then(setExpiringDomains);
  }, [fetchStats, fetchExpiringDomains]);
  
  const chartData = stats ? [
    { name: '正常', value: stats.valid, color: '#22c55e' },
    { name: '即将过期', value: stats.expiringSoon, color: '#eab308' },
    { name: '已过期', value: stats.expired, color: '#ef4444' },
  ] : [];
  
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('zh-CN');
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">仪表盘</h1>
          <p className="text-slate-500 mt-1">SSL 证书状态概览</p>
        </div>
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-blue-50 rounded-full">
          <Activity className="w-4 h-4 text-blue-600" />
          <span className="text-sm text-blue-700 font-medium">实时监控中</span>
        </div>
      </div>
      
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 stagger-children">
        <CertificateCard
          title="证书总数"
          count={stats?.total || 0}
          icon="shield"
        />
        <CertificateCard
          title="正常证书"
          count={stats?.valid || 0}
          icon="success"
        />
        <CertificateCard
          title="即将过期"
          count={stats?.expiringSoon || 0}
          icon="alert"
        />
        <CertificateCard
          title="已过期"
          count={stats?.expired || 0}
          icon="error"
        />
      </div>
      
      {/* Charts and Expiring List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Distribution */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/50 overflow-hidden card-hover">
          <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-xl">
                  <TrendingUp className="w-5 h-5 text-blue-600" />
                </div>
                <h2 className="text-lg font-semibold text-slate-900">证书状态分布</h2>
              </div>
            </div>
          </div>
          <div className="p-6">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid #e2e8f0',
                      borderRadius: '12px',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-6 mt-2">
              {chartData.map((item) => (
                <div key={item.name} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full shadow-sm" style={{ backgroundColor: item.color }} />
                  <span className="text-sm text-slate-600 font-medium">{item.name}</span>
                  <span className="text-sm text-slate-400">({item.value})</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        
        {/* Expiring Domains */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/50 overflow-hidden card-hover">
          <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-100 rounded-xl">
                  <AlertTriangle className="w-5 h-5 text-amber-600" />
                </div>
                <h2 className="text-lg font-semibold text-slate-900">即将过期域名</h2>
              </div>
              <button
                onClick={() => navigate('/domains?status=expiring_soon')}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium transition-colors"
              >
                查看全部
              </button>
            </div>
          </div>
          
          {expiringDomains.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-500">
              <div className="p-4 bg-green-100 rounded-2xl mb-4">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
              <p className="font-medium">暂无即将过期的证书</p>
              <p className="text-sm text-slate-400 mt-1">所有证书状态正常</p>
            </div>
          ) : (
            <div className="p-4 space-y-2">
              {expiringDomains.slice(0, 5).map((domain) => (
                <div
                  key={domain.id}
                  onClick={() => navigate(`/domains/${domain.id}`)}
                  className="flex items-center justify-between p-4 bg-slate-50/50 hover:bg-slate-100 rounded-xl cursor-pointer transition-all duration-200 group"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate group-hover:text-blue-700 transition-colors">
                      {domain.domain}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">到期: {formatDate(domain.validTo)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`
                      text-sm font-semibold px-3 py-1 rounded-full
                      ${domain.daysUntilExpiry <= 7 
                        ? 'bg-red-100 text-red-700' 
                        : 'bg-amber-100 text-amber-700'}
                    `}>
                      {domain.daysUntilExpiry} 天
                    </span>
                    <StatusBadge status={domain.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
