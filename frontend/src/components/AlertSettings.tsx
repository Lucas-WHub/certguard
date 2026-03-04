import { useState, useEffect } from 'react';
import { Mail, Webhook, Bell, Save, Check, AlertTriangle } from 'lucide-react';
import { cn } from '../lib/utils';
import type { AlertSettings } from '../types';

interface AlertSettingsFormProps {
  settings: AlertSettings | null;
  onSave: (settings: Partial<AlertSettings>) => Promise<void>;
  loading?: boolean;
}

const alertDaysOptions = [
  { value: 30, label: '30 天' },
  { value: 14, label: '14 天' },
  { value: 7, label: '7 天' },
  { value: 1, label: '1 天' },
];

export function AlertSettingsForm({ settings, onSave, loading }: AlertSettingsFormProps) {
  const [emailEnabled, setEmailEnabled] = useState(false);
  const [email, setEmail] = useState('');
  const [webhookEnabled, setWebhookEnabled] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [alertDays, setAlertDays] = useState<number[]>([30, 7]);
  const [saved, setSaved] = useState(false);
  
  useEffect(() => {
    if (settings) {
      setEmailEnabled(settings.emailEnabled);
      setEmail(settings.email || '');
      setWebhookEnabled(settings.webhookEnabled);
      setWebhookUrl(settings.webhookUrl || '');
      setAlertDays(settings.alertDays);
    }
  }, [settings]);
  
  const handleToggleDay = (day: number) => {
    setAlertDays(prev => 
      prev.includes(day) 
        ? prev.filter(d => d !== day)
        : [...prev, day].sort((a, b) => b - a)
    );
  };
  
  const handleSave = async () => {
    await onSave({
      emailEnabled,
      email: emailEnabled ? email : '',
      webhookEnabled,
      webhookUrl: webhookEnabled ? webhookUrl : '',
      alertDays,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };
  
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200/50 overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-100 rounded-xl">
            <Bell className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">告警设置</h2>
            <p className="text-sm text-slate-500">配置证书到期提醒通知</p>
          </div>
        </div>
      </div>
      
      <div className="p-6 space-y-6">
        {/* Email Settings */}
        <div className="p-5 border border-slate-200 rounded-2xl hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg shadow-blue-500/20">
                <Mail className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900">邮件通知</h3>
                <p className="text-sm text-slate-500">通过邮件接收证书告警</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setEmailEnabled(!emailEnabled)}
              className={cn(
                'relative inline-flex h-7 w-12 items-center rounded-full transition-all duration-300',
                emailEnabled ? 'bg-gradient-to-r from-blue-500 to-blue-600' : 'bg-slate-200'
              )}
            >
              <span className={cn(
                'inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform duration-300',
                emailEnabled ? 'translate-x-6' : 'translate-x-1'
              )} />
            </button>
          </div>
          
          {emailEnabled && (
            <div className="mt-4 pt-4 border-t border-slate-100 animate-fade-in">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                className="w-full px-4 py-3.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all duration-200 bg-slate-50/50"
              />
            </div>
          )}
        </div>
        
        {/* Webhook Settings */}
        <div className="p-5 border border-slate-200 rounded-2xl hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl shadow-lg shadow-green-500/20">
                <Webhook className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900">WebHook 通知</h3>
                <p className="text-sm text-slate-500">通过 WebHook 发送告警到你的服务</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setWebhookEnabled(!webhookEnabled)}
              className={cn(
                'relative inline-flex h-7 w-12 items-center rounded-full transition-all duration-300',
                webhookEnabled ? 'bg-gradient-to-r from-green-500 to-emerald-500' : 'bg-slate-200'
              )}
            >
              <span className={cn(
                'inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform duration-300',
                webhookEnabled ? 'translate-x-6' : 'translate-x-1'
              )} />
            </button>
          </div>
          
          {webhookEnabled && (
            <div className="mt-4 pt-4 border-t border-slate-100 animate-fade-in">
              <input
                type="url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://your-server.com/webhook"
                className="w-full px-4 py-3.5 rounded-xl border border-slate-200 focus:border-green-500 focus:ring-4 focus:ring-green-500/10 outline-none transition-all duration-200 bg-slate-50/50"
              />
            </div>
          )}
        </div>
        
        {/* Alert Days */}
        <div className="p-5 border border-slate-200 rounded-2xl hover:border-slate-300 transition-colors">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-gradient-to-br from-amber-500 to-orange-500 rounded-xl shadow-lg shadow-amber-500/20">
              <AlertTriangle className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">提醒时机</h3>
              <p className="text-sm text-slate-500">证书到期前多少天发送告警通知</p>
            </div>
          </div>
          
          <div className="flex flex-wrap gap-3 mt-4">
            {alertDaysOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => handleToggleDay(option.value)}
                className={cn(
                  'px-5 py-2.5 rounded-xl text-sm font-medium border-2 transition-all duration-200',
                  alertDays.includes(option.value)
                    ? 'border-blue-500 bg-gradient-to-r from-blue-50 to-cyan-50 text-blue-700 shadow-sm'
                    : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                )}
              >
                {alertDays.includes(option.value) && (
                  <Check className="w-4 h-4 inline-block mr-1.5" />
                )}
                {option.label}
              </button>
            ))}
          </div>
        </div>
        
        {/* Save Button */}
        <button
          onClick={handleSave}
          disabled={loading}
          className={cn(
            'w-full flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl font-semibold transition-all duration-200 btn-press',
            saved 
              ? 'bg-gradient-to-r from-green-500 to-emerald-500 text-white shadow-lg shadow-green-500/25' 
              : 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-500/25 hover:from-blue-700 hover:to-blue-600',
            loading && 'opacity-50 cursor-not-allowed'
          )}
        >
          {saved ? (
            <>
              <Check className="w-5 h-5" />
              保存成功
            </>
          ) : loading ? (
            <>
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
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
