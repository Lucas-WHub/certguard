import { CheckCircle, XCircle, AlertTriangle, Clock } from 'lucide-react';
import { cn } from '../lib/utils';
import type { DetectionHistory, CertificateStatus } from '../types';

interface TimelineProps {
  items: DetectionHistory[];
}

const statusIcons: Record<CertificateStatus, typeof CheckCircle> = {
  valid: CheckCircle,
  expiring_soon: AlertTriangle,
  expired: XCircle,
  error: XCircle,
};

const statusColors: Record<CertificateStatus, string> = {
  valid: 'text-green-500',
  expiring_soon: 'text-yellow-500',
  expired: 'text-red-500',
  error: 'text-gray-500',
};

export function Timeline({ items }: TimelineProps) {
  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-slate-500">
        <Clock className="w-12 h-12 mb-3 text-slate-300" />
        <p>暂无检测记录</p>
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-slate-200" />
      
      <div className="space-y-6">
        {items.map((item, index) => {
          const Icon = statusIcons[item.status];
          const colorClass = statusColors[item.status];
          
          return (
            <div key={item.id || index} className="relative flex gap-4">
              <div className={cn(
                'relative z-10 flex items-center justify-center w-8 h-8 rounded-full bg-white border-2 border-slate-200',
                colorClass
              )}>
                <Icon className="w-4 h-4" />
              </div>
              
              <div className="flex-1 pb-6">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-slate-900">
                    {formatDateTime(item.timestamp)}
                  </span>
                  <span className={cn(
                    'px-2 py-0.5 rounded text-xs font-medium',
                    item.status === 'valid' ? 'bg-green-100 text-green-700' :
                    item.status === 'expiring_soon' ? 'bg-yellow-100 text-yellow-700' :
                    item.status === 'expired' ? 'bg-red-100 text-red-700' :
                    'bg-gray-100 text-gray-700'
                  )}>
                    {item.status === 'valid' ? '正常' :
                     item.status === 'expiring_soon' ? '即将过期' :
                     item.status === 'expired' ? '已过期' : '检测失败'}
                  </span>
                </div>
                
                {item.error ? (
                  <p className="mt-1 text-sm text-red-600">{item.error}</p>
                ) : (
                  <div className="mt-2 space-y-1">
                    <p className="text-sm text-slate-600">
                      颁发机构: {item.issuer || '-'}
                    </p>
                    <p className="text-sm text-slate-600">
                      有效期: {new Date(item.validFrom).toLocaleDateString('zh-CN')} - {new Date(item.validTo).toLocaleDateString('zh-CN')}
                    </p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
