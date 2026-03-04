import { useState, useEffect } from 'react';
import { 
  Bell, 
  Webhook, 
  Mail, 
  MessageSquare, 
  Plus, 
  Trash2,
  Save,
  Loader2,
  AlertTriangle
} from 'lucide-react';
import { cn } from '../lib/utils';
import type { AlertThreshold, NotificationChannel, AlertSettings } from '../types';

interface AdvancedAlertSettingsProps {
  settings: AlertSettings | null;
  onUpdate: (settings: Partial<AlertSettings>) => Promise<void>;
  loading?: boolean;
}

const channelIcons: Record<string, typeof Mail> = {
  email: Mail,
  webhook: Webhook,
  dingtalk: MessageSquare,
  wecom: MessageSquare,
  slack: MessageSquare,
};

const channelLabels: Record<string, string> = {
  email: '邮件',
  webhook: 'Webhook',
  dingtalk: '钉钉',
  wecom: '企业微信',
  slack: 'Slack',
};

const defaultThresholds: AlertThreshold[] = [
  { days: 30, enabled: true, type: 'warning' },
  { days: 14, enabled: true, type: 'warning' },
  { days: 7, enabled: true, type: 'critical' },
  { days: 1, enabled: true, type: 'critical' },
];

export function AdvancedAlertSettings({ 
  settings, 
  onUpdate,
  loading 
}: AdvancedAlertSettingsProps) {
  const [thresholds, setThresholds] = useState<AlertThreshold[]>(
    settings?.alertThresholds || defaultThresholds
  );
  const [channels, setChannels] = useState<NotificationChannel[]>(
    settings?.notificationChannels || []
  );
  const [showAddChannel, setShowAddChannel] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) {
      setThresholds(settings.alertThresholds || defaultThresholds);
      setChannels(settings.notificationChannels || []);
    }
  }, [settings]);

  const handleAddThreshold = () => {
    setThresholds([...thresholds, { days: 30, enabled: true, type: 'warning' }]);
  };

  const handleRemoveThreshold = (index: number) => {
    setThresholds(thresholds.filter((_, i) => i !== index));
  };

  const handleThresholdChange = (index: number, field: keyof AlertThreshold, value: any) => {
    setThresholds(thresholds.map((t, i) => 
      i === index ? { ...t, [field]: value } : t
    ));
  };

  const handleAddChannel = (type: string) => {
    const newChannel: NotificationChannel = {
      id: Date.now().toString(),
      type: type as NotificationChannel['type'],
      name: channelLabels[type],
      enabled: true,
      config: {},
    };
    setChannels([...channels, newChannel]);
    setShowAddChannel(false);
  };

  const handleRemoveChannel = (id: string) => {
    setChannels(channels.filter(c => c.id !== id));
  };

  const handleChannelChange = (id: string, field: keyof NotificationChannel, value: any) => {
    setChannels(channels.map(c => 
      c.id === id ? { ...c, [field]: value } : c
    ));
  };

  const handleChannelConfigChange = (id: string, key: string, value: string) => {
    setChannels(channels.map(c => 
      c.id === id ? { ...c, config: { ...c.config, [key]: value } } : c
    ));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onUpdate({
        alertThresholds: thresholds,
        notificationChannels: channels,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Alert Thresholds */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            告警阈值配置
          </h3>
          <button
            onClick={handleAddThreshold}
            className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
          >
            <Plus className="w-4 h-4" />
            添加阈值
          </button>
        </div>
        
        <div className="space-y-3">
          {thresholds.map((threshold, index) => (
            <div 
              key={index}
              className={cn(
                'flex items-center gap-4 p-4 rounded-xl border transition-all',
                threshold.enabled 
                  ? 'bg-white border-slate-200' 
                  : 'bg-slate-50 border-slate-100 opacity-60'
              )}
            >
              <input
                type="checkbox"
                checked={threshold.enabled}
                onChange={(e) => handleThresholdChange(index, 'enabled', e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={threshold.days}
                  onChange={(e) => handleThresholdChange(index, 'days', parseInt(e.target.value) || 0)}
                  className="w-20 px-3 py-2 text-center border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={!threshold.enabled}
                />
                <span className="text-sm text-slate-600">天</span>
              </div>
              
              <select
                value={threshold.type}
                onChange={(e) => handleThresholdChange(index, 'type', e.target.value)}
                className={cn(
                  'px-3 py-2 border rounded-lg text-sm font-medium',
                  threshold.type === 'warning' 
                    ? 'bg-yellow-50 border-yellow-200 text-yellow-700'
                    : 'bg-red-50 border-red-200 text-red-700',
                  !threshold.enabled && 'opacity-50'
                )}
                disabled={!threshold.enabled}
              >
                <option value="warning">警告</option>
                <option value="critical">紧急</option>
              </select>
              
              <button
                onClick={() => handleRemoveThreshold(index)}
                className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          
          {thresholds.length === 0 && (
            <div className="text-center py-8 text-slate-500">
              <AlertTriangle className="w-12 h-12 mx-auto mb-2 text-slate-300" />
              <p>暂无告警阈值配置</p>
            </div>
          )}
        </div>
      </div>

      {/* Notification Channels */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <Bell className="w-5 h-5 text-blue-600" />
            通知渠道配置
          </h3>
          <button
            onClick={() => setShowAddChannel(!showAddChannel)}
            className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
          >
            <Plus className="w-4 h-4" />
            添加渠道
          </button>
        </div>

        {/* Add Channel Dropdown */}
        {showAddChannel && (
          <div className="mb-4 p-4 bg-slate-50 rounded-xl">
            <p className="text-sm text-slate-600 mb-3">选择渠道类型:</p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(channelLabels).map(([type, label]) => {
                const Icon = channelIcons[type];
                return (
                  <button
                    key={type}
                    onClick={() => handleAddChannel(type)}
                    className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition-all"
                  >
                    <Icon className="w-4 h-4 text-slate-600" />
                    <span className="text-sm font-medium">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Channel List */}
        <div className="space-y-4">
          {channels.map((channel) => {
            const Icon = channelIcons[channel.type] || Webhook;
            return (
              <div 
                key={channel.id}
                className={cn(
                  'p-4 rounded-xl border transition-all',
                  channel.enabled 
                    ? 'bg-white border-slate-200' 
                    : 'bg-slate-50 border-slate-100 opacity-60'
                )}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center">
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                    <input
                      type="text"
                      value={channel.name}
                      onChange={(e) => handleChannelChange(channel.id, 'name', e.target.value)}
                      className="font-medium text-slate-900 border-none bg-transparent focus:ring-0"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={channel.enabled}
                        onChange={(e) => handleChannelChange(channel.id, 'enabled', e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-slate-600">启用</span>
                    </label>
                    <button
                      onClick={() => handleRemoveChannel(channel.id)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                
                {/* Channel-specific config */}
                <div className="pl-13 ml-13 space-y-2">
                  {channel.type === 'email' && (
                    <input
                      type="email"
                      placeholder="邮箱地址"
                      value={channel.config.email || ''}
                      onChange={(e) => handleChannelConfigChange(channel.id, 'email', e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  )}
                  {(channel.type === 'webhook' || channel.type === 'dingtalk' || channel.type === 'wecom' || channel.type === 'slack') && (
                    <input
                      type="url"
                      placeholder="Webhook URL"
                      value={channel.config.url || ''}
                      onChange={(e) => handleChannelConfigChange(channel.id, 'url', e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  )}
                </div>
              </div>
            );
          })}
          
          {channels.length === 0 && (
            <div className="text-center py-8 text-slate-500">
              <Bell className="w-12 h-12 mx-auto mb-2 text-slate-300" />
              <p>暂无通知渠道配置</p>
              <p className="text-xs mt-1">点击上方按钮添加通知渠道</p>
            </div>
          )}
        </div>
      </div>

      {/* Save Button */}
      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving || loading}
          className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-500 text-white font-medium rounded-xl hover:from-blue-700 hover:to-blue-600 transition-all disabled:opacity-50"
        >
          {saving ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              保存中...
            </>
          ) : (
            <>
              <Save className="w-5 h-5" />
              保存设置
            </>
          )}
        </button>
      </div>
    </div>
  );
}
