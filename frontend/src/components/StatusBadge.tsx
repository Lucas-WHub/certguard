import { cn } from '../lib/utils';
import type { CertificateStatus } from '../types';
import { CheckCircle, AlertTriangle, XCircle, HelpCircle } from 'lucide-react';

interface StatusBadgeProps {
  status: CertificateStatus;
  className?: string;
  showIcon?: boolean;
}

const statusConfig: Record<CertificateStatus, { 
  label: string; 
  className: string;
  icon: typeof CheckCircle;
}> = {
  valid: { 
    label: '正常', 
    className: 'bg-gradient-to-r from-green-50 to-emerald-50 text-green-700 border-green-200',
    icon: CheckCircle,
  },
  expiring_soon: { 
    label: '即将过期', 
    className: 'bg-gradient-to-r from-amber-50 to-yellow-50 text-amber-700 border-amber-200',
    icon: AlertTriangle,
  },
  expired: { 
    label: '已过期', 
    className: 'bg-gradient-to-r from-red-50 to-rose-50 text-red-700 border-red-200',
    icon: XCircle,
  },
  error: { 
    label: '检测失败', 
    className: 'bg-gradient-to-r from-slate-50 to-gray-50 text-slate-600 border-slate-200',
    icon: HelpCircle,
  },
};

export function StatusBadge({ status, className, showIcon = false }: StatusBadgeProps) {
  const config = statusConfig[status];
  const Icon = config.icon;
  
  return (
    <span className={cn(
      'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border',
      config.className,
      className
    )}>
      {showIcon && <Icon className="w-3.5 h-3.5" />}
      {config.label}
    </span>
  );
}
