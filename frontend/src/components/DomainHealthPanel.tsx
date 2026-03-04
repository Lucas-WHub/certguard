import { 
  Globe, 
  ArrowRight, 
  ShieldCheck,
  ShieldAlert,
  Server,
  MinusCircle
} from 'lucide-react';
import { cn } from '../lib/utils';
import type { DomainHealth } from '../types';

interface DomainHealthPanelProps {
  health: DomainHealth;
}

const httpStatusColors: Record<string, string> = {
  '2': 'text-green-600 bg-green-50 border-green-200',
  '3': 'text-blue-600 bg-blue-50 border-blue-200',
  '4': 'text-orange-600 bg-orange-50 border-orange-200',
  '5': 'text-red-600 bg-red-50 border-red-200',
};

const getStatusColor = (code: number): string => {
  if (code >= 200 && code < 300) return httpStatusColors['2'];
  if (code >= 300 && code < 400) return httpStatusColors['3'];
  if (code >= 400 && code < 500) return httpStatusColors['4'];
  return httpStatusColors['5'];
};

export function DomainHealthPanel({ health }: DomainHealthPanelProps) {
  const formatResponseTime = (ms: number): string => {
    if (ms < 100) return `${ms}ms (优秀)`;
    if (ms < 300) return `${ms}ms (良好)`;
    if (ms < 500) return `${ms}ms (一般)`;
    return `${ms}ms (较慢)`;
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200">
      <div className="p-4 border-b border-slate-200">
        <h3 className="font-semibold text-slate-900 flex items-center gap-2">
          <Globe className="w-5 h-5 text-blue-600" />
          域名健康状况
        </h3>
      </div>
      
      <div className="p-4 space-y-4">
        {/* HTTP Status & Response Time */}
        <div className="grid grid-cols-2 gap-4">
          <div className={cn(
            'p-4 rounded-xl border',
            getStatusColor(health.httpStatus)
          )}>
            <p className="text-xs opacity-70 mb-1">HTTP 状态</p>
            <p className="text-2xl font-bold">{health.httpStatus}</p>
          </div>
          
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
            <p className="text-xs text-slate-500 mb-1">响应时间</p>
            <p className="text-lg font-semibold text-slate-900">
              {formatResponseTime(health.responseTime)}
            </p>
          </div>
        </div>

        {/* Server Info */}
        <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl">
          <Server className="w-5 h-5 text-slate-400 mt-0.5" />
          <div>
            <p className="text-xs text-slate-500">服务器</p>
            <p className="text-sm font-medium text-slate-900">{health.serverInfo || '-'}</p>
          </div>
        </div>

        {/* Redirect Chain */}
        {health.redirectChain.length > 0 && (
          <div>
            <p className="text-sm font-medium text-slate-900 mb-2">重定向链</p>
            <div className="space-y-2">
              {health.redirectChain.map((redirect, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <div className="flex-1 flex items-center gap-2 p-2 bg-slate-50 rounded-lg text-sm overflow-hidden">
                    <span className={cn(
                      'px-2 py-0.5 rounded text-xs font-medium',
                      getStatusColor(redirect.statusCode)
                    )}>
                      {redirect.statusCode}
                    </span>
                    <span className="truncate text-slate-700">{redirect.url}</span>
                  </div>
                  {idx < health.redirectChain.length - 1 && (
                    <ArrowRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* HSTS Status */}
        <div>
          <p className="text-sm font-medium text-slate-900 mb-2">HSTS 状态</p>
          <div className={cn(
            'flex items-center gap-3 p-4 rounded-xl border',
            health.hsts.enabled 
              ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-200'
              : 'bg-slate-50 border-slate-200'
          )}>
            {health.hsts.enabled ? (
              <ShieldCheck className="w-6 h-6 text-green-600" />
            ) : (
              <ShieldAlert className="w-6 h-6 text-slate-400" />
            )}
            <div className="flex-1">
              <p className={cn(
                'font-medium',
                health.hsts.enabled ? 'text-green-900' : 'text-slate-600'
              )}>
                {health.hsts.enabled ? '已启用 HSTS' : '未启用 HSTS'}
              </p>
              {health.hsts.enabled && (
                <div className="flex flex-wrap gap-2 mt-1">
                  {health.hsts.maxAge && (
                    <span className="text-xs text-green-700">
                      最大有效期: {health.hsts.maxAge}秒
                    </span>
                  )}
                  {health.hsts.includeSubDomains && (
                    <span className="px-1.5 py-0.5 bg-green-100 text-green-700 text-xs rounded">
                      包含子域名
                    </span>
                  )}
                  {health.hsts.preload && (
                    <span className="px-1.5 py-0.5 bg-blue-100 text-blue-700 text-xs rounded">
                      预加载
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* No Redirects */}
        {health.redirectChain.length === 0 && (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <MinusCircle className="w-4 h-4" />
            无重定向
          </div>
        )}
      </div>
    </div>
  );
}
