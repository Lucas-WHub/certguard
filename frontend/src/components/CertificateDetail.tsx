import { 
  Building2, 
  Calendar, 
  Hash, 
  Shield, 
  Link2,
  RefreshCw,
  Trash2,
  Bell
} from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { Timeline } from './Timeline';
import { cn } from '../lib/utils';
import type { Certificate, DetectionHistory, AlertRecord } from '../types';

interface CertificateDetailProps {
  certificate: Certificate;
  history: DetectionHistory[];
  alertRecords: AlertRecord[];
  onCheck?: () => void;
  onDelete?: () => void;
  onSetAlert?: () => void;
  loading?: boolean;
}

export function CertificateDetail({
  certificate,
  history,
  alertRecords,
  onCheck,
  onDelete,
  onSetAlert,
  loading
}: CertificateDetailProps) {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{certificate.domain}</h1>
          <div className="flex items-center gap-3 mt-2">
            <StatusBadge status={certificate.status} />
            <span className="text-sm text-slate-500">
              {certificate.daysUntilExpiry > 0 
                ? `还有 ${certificate.daysUntilExpiry} 天过期` 
                : `已过期 ${Math.abs(certificate.daysUntilExpiry)} 天`}
            </span>
          </div>
        </div>
        
        <div className="flex gap-2">
          <button
            onClick={onCheck}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-700 bg-blue-50 rounded-lg hover:bg-blue-100 disabled:opacity-50 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            重新检测
          </button>
          <button
            onClick={onSetAlert}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-purple-700 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors"
          >
            <Bell className="w-4 h-4" />
            设置提醒
          </button>
          <button
            onClick={onDelete}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-700 bg-red-50 rounded-lg hover:bg-red-100 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            删除
          </button>
        </div>
      </div>

      {/* Certificate Info */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">证书信息</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <Building2 className="w-5 h-5 text-slate-400 mt-0.5" />
              <div>
                <p className="text-sm text-slate-500">颁发机构</p>
                <p className="text-sm font-medium text-slate-900">{certificate.issuer || '-'}</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <Shield className="w-5 h-5 text-slate-400 mt-0.5" />
              <div>
                <p className="text-sm text-slate-500">证书主题</p>
                <p className="text-sm font-medium text-slate-900">{certificate.subject || '-'}</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <Hash className="w-5 h-5 text-slate-400 mt-0.5" />
              <div>
                <p className="text-sm text-slate-500">序列号</p>
                <p className="text-sm font-medium text-slate-900 font-mono">{certificate.serialNumber || '-'}</p>
              </div>
            </div>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <Calendar className="w-5 h-5 text-slate-400 mt-0.5" />
              <div>
                <p className="text-sm text-slate-500">有效期</p>
                <p className="text-sm font-medium text-slate-900">
                  {new Date(certificate.validFrom).toLocaleDateString('zh-CN')} - {new Date(certificate.validTo).toLocaleDateString('zh-CN')}
                </p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <Link2 className="w-5 h-5 text-slate-400 mt-0.5" />
              <div>
                <p className="text-sm text-slate-500">签名算法</p>
                <p className="text-sm font-medium text-slate-900">{certificate.signatureAlgorithm || '-'}</p>
              </div>
            </div>
          </div>
        </div>
        
        {/* Certificate Chain */}
        {certificate.certificateChain && certificate.certificateChain.length > 0 && (
          <div className="mt-6 pt-6 border-t border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">证书链</h3>
            <div className="space-y-3">
              {certificate.certificateChain.map((cert, index) => (
                <div key={index} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                  <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-xs font-medium text-blue-700">
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-900">{cert.subject}</p>
                    <p className="text-xs text-slate-500">颁发者: {cert.issuer}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Detection History */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">检测历史</h2>
        <Timeline items={history} />
      </div>

      {/* Alert Records */}
      {alertRecords.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">告警记录</h2>
          <div className="space-y-3">
            {alertRecords.map((record) => (
              <div key={record.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                <div className={cn(
                  'w-2 h-2 rounded-full',
                  record.alertType === 'expired' ? 'bg-red-500' :
                  record.alertType === 'expiry_warning' ? 'bg-yellow-500' :
                  'bg-gray-500'
                )} />
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-900">{record.message}</p>
                  <p className="text-xs text-slate-500">
                    {new Date(record.timestamp).toLocaleString('zh-CN')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
