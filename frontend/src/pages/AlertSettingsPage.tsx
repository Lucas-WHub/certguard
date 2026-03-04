import { useEffect, useState } from 'react';
import { AlertSettingsForm } from '../components/AlertSettings';
import { AdvancedAlertSettings } from '../components/AdvancedAlertSettings';
import { useDomainStore } from '../store/domainStore';
import { cn } from '../lib/utils';

type TabType = 'basic' | 'advanced';

export function AlertSettingsPage() {
  const { alertSettings, fetchAlertSettings, updateAlertSettings, loading } = useDomainStore();
  const [activeTab, setActiveTab] = useState<TabType>('basic');
  
  useEffect(() => {
    fetchAlertSettings();
  }, [fetchAlertSettings]);
  
  const tabs: { id: TabType; label: string }[] = [
    { id: 'basic', label: '基本设置' },
    { id: 'advanced', label: '高级设置' },
  ];
  
  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">告警设置</h1>
        <p className="text-slate-500 mt-1">配置证书到期提醒通知</p>
      </div>
      
      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-slate-100 rounded-xl mb-6">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'flex-1 py-2.5 px-4 text-sm font-medium rounded-lg transition-all duration-200',
              activeTab === tab.id
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
      
      {/* Tab Content */}
      {activeTab === 'basic' ? (
        <AlertSettingsForm
          settings={alertSettings}
          onSave={updateAlertSettings}
          loading={loading}
        />
      ) : (
        <AdvancedAlertSettings
          settings={alertSettings}
          onUpdate={updateAlertSettings}
          loading={loading}
        />
      )}
    </div>
  );
}
