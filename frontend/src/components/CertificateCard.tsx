import { Shield, AlertTriangle, XCircle, CheckCircle } from 'lucide-react';
import { cn } from '../lib/utils';

interface CertificateCardProps {
  title: string;
  count: number;
  icon: 'shield' | 'alert' | 'error' | 'success';
  className?: string;
}

const iconMap = {
  shield: Shield,
  alert: AlertTriangle,
  error: XCircle,
  success: CheckCircle,
};

const configMap = {
  shield: {
    gradient: 'from-blue-500 to-blue-600',
    shadowColor: 'shadow-blue-500/20',
    iconBg: 'bg-white/20',
  },
  alert: {
    gradient: 'from-amber-500 to-orange-500',
    shadowColor: 'shadow-amber-500/20',
    iconBg: 'bg-white/20',
  },
  error: {
    gradient: 'from-red-500 to-rose-500',
    shadowColor: 'shadow-red-500/20',
    iconBg: 'bg-white/20',
  },
  success: {
    gradient: 'from-green-500 to-emerald-500',
    shadowColor: 'shadow-green-500/20',
    iconBg: 'bg-white/20',
  },
};

export function CertificateCard({ title, count, icon, className }: CertificateCardProps) {
  const Icon = iconMap[icon];
  const config = configMap[icon];
  
  return (
    <div className={cn(
      'bg-white rounded-2xl border border-slate-200/50 overflow-hidden card-hover relative group',
      className
    )}>
      {/* Gradient accent at top */}
      <div className={cn(
        'absolute top-0 left-0 right-0 h-1 bg-gradient-to-r',
        config.gradient
      )} />
      
      <div className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500">{title}</p>
            <p className="text-3xl font-bold text-slate-900 mt-2 tracking-tight">{count}</p>
          </div>
          <div className={cn(
            'p-4 rounded-2xl bg-gradient-to-br shadow-lg',
            config.gradient,
            config.shadowColor
          )}>
            <Icon className="w-6 h-6 text-white" />
          </div>
        </div>
        
        {/* Subtle hover glow */}
        <div className={cn(
          'absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none',
          'bg-gradient-to-br from-transparent via-transparent to-white/30'
        )} />
      </div>
    </div>
  );
}
