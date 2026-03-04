import { useNavigate } from 'react-router-dom';
import { Edit, Trash2, RefreshCw, Search, Filter } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import type { Domain } from '../types';
import { cn } from '../lib/utils';

interface DomainTableProps {
  domains: Domain[];
  loading?: boolean;
  onDelete?: (id: string) => void;
  onCheck?: (id: string) => void;
}

export function DomainTable({ domains, loading, onDelete, onCheck }: DomainTableProps) {
  const navigate = useNavigate();
  
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('zh-CN');
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200/50 overflow-hidden">
      {/* Table header */}
      <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-xl">
              <Filter className="w-4 h-4 text-blue-600" />
            </div>
            <span className="font-semibold text-slate-900">域名列表</span>
          </div>
          <span className="text-sm text-slate-500">
            共 {domains.length} 条记录
          </span>
        </div>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50/50 border-b border-slate-200">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                域名
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                状态
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                颁发机构
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                到期时间
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                剩余天数
              </th>
              <th className="px-6 py-4 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">
                操作
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-6 py-16 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
                    <span className="text-slate-500">加载中...</span>
                  </div>
                </td>
              </tr>
            ) : domains.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-16 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <div className="p-3 bg-slate-100 rounded-full">
                      <Search className="w-6 h-6 text-slate-400" />
                    </div>
                    <p className="text-slate-500 font-medium">暂无数据</p>
                    <p className="text-sm text-slate-400">添加域名以开始监控</p>
                  </div>
                </td>
              </tr>
            ) : (
              domains.map((domain) => (
                <tr 
                  key={domain.id} 
                  className="hover:bg-slate-50/80 transition-all duration-150 cursor-pointer group"
                  onClick={() => navigate(`/domains/${domain.id}`)}
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-50 to-cyan-50 flex items-center justify-center">
                        <span className="text-blue-600 text-xs font-bold">
                          {domain.domain.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <span className="text-sm font-semibold text-slate-900 group-hover:text-blue-700 transition-colors">
                        {domain.domain}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <StatusBadge status={domain.status} />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm text-slate-600">{domain.issuer || '-'}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm text-slate-600">{formatDate(domain.validTo)}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={cn(
                      'text-sm font-semibold px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5',
                      domain.daysUntilExpiry <= 7 
                        ? 'bg-red-50 text-red-700' 
                        : domain.daysUntilExpiry <= 30
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-green-50 text-green-700'
                    )}>
                      {domain.daysUntilExpiry <= 7 && (
                        <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                      )}
                      {domain.daysUntilExpiry} 天
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => onCheck?.(domain.id)}
                        className="p-2 rounded-xl hover:bg-blue-50 text-slate-500 hover:text-blue-600 transition-all duration-200"
                        title="重新检测"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => navigate(`/domains/${domain.id}/edit`)}
                        className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition-all duration-200"
                        title="编辑"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDelete?.(domain.id)}
                        className="p-2 rounded-xl hover:bg-red-50 text-slate-500 hover:text-red-600 transition-all duration-200"
                        title="删除"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
