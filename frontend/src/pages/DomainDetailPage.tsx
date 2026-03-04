import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  RefreshCw,
  Trash2,
  Bell,
  FileText,
  Shield,
  Activity,
  History,
  Loader2
} from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { EnhancedCertificateInfo } from '../components/EnhancedCertificateInfo';
import { SSLGradeCard } from '../components/SSLGradeCard';
import { DomainHealthPanel } from '../components/DomainHealthPanel';
import { CertificateHistory } from '../components/CertificateHistory';
import { useDomainStore } from '../store/domainStore';
import { cn } from '../lib/utils';

type TabType = 'info' | 'ssl' | 'health' | 'history';

export function DomainDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabType>('info');
  
  const { 
    currentDomain, 
    history, 
    loading,
    fetchDomain, 
    fetchHistory, 
    fetchAlertRecords,
    fetchSSLDetails,
    fetchDomainHealth,
    checkDomain,
    deleteDomain,
    compareHistoryVersions
  } = useDomainStore();
  
  useEffect(() => {
    if (id) {
      fetchDomain(id);
      fetchHistory(id);
      fetchAlertRecords(id);
    }
  }, [id, fetchDomain, fetchHistory, fetchAlertRecords]);
  
  // Fetch additional data when switching tabs
  useEffect(() => {
    if (!id) return;
    
    if (activeTab === 'ssl' && currentDomain && !currentDomain.sslGrade) {
      fetchSSLDetails(id);
    }
    
    if (activeTab === 'health' && currentDomain && !currentDomain.domainHealth) {
      fetchDomainHealth(id);
    }
  }, [activeTab, id]);
  
  const handleCheck = async () => {
    if (id) {
      await checkDomain(id);
    }
  };
  
  const handleDelete = async () => {
    if (id && confirm('确定要删除这个域名吗？')) {
      await deleteDomain(id);
      navigate('/domains');
    }
  };
  
  const handleSetAlert = () => {
    navigate('/alerts');
  };

  const handleCompareVersions = async (v1: string, v2: string) => {
    if (!id) return [];
    return compareHistoryVersions(id, v1, v2);
  };
  
  if (loading && !currentDomain) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }
  
  if (!currentDomain) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <p className="text-slate-500">域名不存在</p>
        <button
          onClick={() => navigate('/domains')}
          className="mt-4 text-blue-600 hover:text-blue-700"
        >
          返回列表
        </button>
      </div>
    );
  }

  const tabs: { id: TabType; label: string; icon: typeof FileText }[] = [
    { id: 'info', label: '证书信息', icon: FileText },
    { id: 'ssl', label: 'SSL 评级', icon: Shield },
    { id: 'health', label: '域名健康', icon: Activity },
    { id: 'history', label: '历史记录', icon: History },
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'info':
        return (
          <div className="space-y-6">
            {/* Basic Info Card */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">基本信息</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-slate-500">颁发机构</p>
                    <p className="font-medium text-slate-900">{currentDomain.issuer || '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">证书主题</p>
                    <p className="font-medium text-slate-900">{currentDomain.subject || '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">序列号</p>
                    <p className="font-mono text-sm text-slate-900">{currentDomain.serialNumber || '-'}</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-slate-500">有效期</p>
                    <p className="font-medium text-slate-900">
                      {new Date(currentDomain.validFrom).toLocaleDateString('zh-CN')} - {new Date(currentDomain.validTo).toLocaleDateString('zh-CN')}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">签名算法</p>
                    <p className="font-medium text-slate-900">{currentDomain.signatureAlgorithm || '-'}</p>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Enhanced Certificate Info */}
            <EnhancedCertificateInfo certificate={currentDomain} />
          </div>
        );
        
      case 'ssl':
        if (!currentDomain.sslGrade) {
          return (
            <div className="flex flex-col items-center justify-center py-16 text-slate-500">
              <Shield className="w-16 h-16 mb-4 text-slate-300" />
              <p className="mb-2">暂无 SSL 评级信息</p>
              <button
                onClick={() => id && fetchSSLDetails(id)}
                className="text-blue-600 hover:text-blue-700"
              >
                点击获取评级
              </button>
            </div>
          );
        }
        return (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SSLGradeCard 
              sslGrade={currentDomain.sslGrade}
              sslDetails={currentDomain.sslDetails}
            />
          </div>
        );
        
      case 'health':
        if (!currentDomain.domainHealth) {
          return (
            <div className="flex flex-col items-center justify-center py-16 text-slate-500">
              <Activity className="w-16 h-16 mb-4 text-slate-300" />
              <p className="mb-2">暂无域名健康信息</p>
              <button
                onClick={() => id && fetchDomainHealth(id)}
                className="text-blue-600 hover:text-blue-700"
              >
                点击获取健康信息
              </button>
            </div>
          );
        }
        return (
          <DomainHealthPanel health={currentDomain.domainHealth} />
        );
        
      case 'history':
        return (
          <CertificateHistory 
            history={history}
            onCompare={handleCompareVersions}
          />
        );
        
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{currentDomain.domain}</h1>
          <div className="flex items-center gap-3 mt-2">
            <StatusBadge status={currentDomain.status} />
            <span className="text-sm text-slate-500">
              {currentDomain.daysUntilExpiry > 0 
                ? `还有 ${currentDomain.daysUntilExpiry} 天过期` 
                : `已过期 ${Math.abs(currentDomain.daysUntilExpiry)} 天`}
            </span>
          </div>
        </div>
        
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleCheck}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-700 bg-blue-50 rounded-lg hover:bg-blue-100 disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
            重新检测
          </button>
          <button
            onClick={handleSetAlert}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-purple-700 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors"
          >
            <Bell className="w-4 h-4" />
            设置提醒
          </button>
          <button
            onClick={handleDelete}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-700 bg-red-50 rounded-lg hover:bg-red-100 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            删除
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-slate-100 rounded-xl">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'flex-1 flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium rounded-lg transition-all duration-200',
              activeTab === tab.id
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            )}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {renderTabContent()}
    </div>
  );
}
