import { useState } from 'react';
import { 
  History, 
  GitCompare, 
  ArrowRight,
  AlertCircle,
  Plus,
  Minus
} from 'lucide-react';
import { cn } from '../lib/utils';
import type { DetectionHistory, CertificateChange } from '../types';

interface CertificateHistoryProps {
  history: DetectionHistory[];
  onCompare?: (v1: string, v2: string) => Promise<CertificateChange[]>;
}

export function CertificateHistory({ history, onCompare }: CertificateHistoryProps) {
  const [selectedVersions, setSelectedVersions] = useState<string[]>([]);
  const [showCompare, setShowCompare] = useState(false);
  const [compareResult, setCompareResult] = useState<CertificateChange[]>([]);
  const [comparing, setComparing] = useState(false);

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleVersionSelect = (timestamp: string) => {
    if (selectedVersions.includes(timestamp)) {
      setSelectedVersions(selectedVersions.filter(t => t !== timestamp));
    } else if (selectedVersions.length < 2) {
      setSelectedVersions([...selectedVersions, timestamp]);
    }
  };

  const handleCompare = async () => {
    if (!onCompare || selectedVersions.length !== 2) return;
    
    setComparing(true);
    try {
      const changes = await onCompare(selectedVersions[0], selectedVersions[1]);
      setCompareResult(changes);
      setShowCompare(true);
    } catch (error) {
      console.error('Compare failed:', error);
    } finally {
      setComparing(false);
    }
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      valid: '正常',
      expiring_soon: '即将过期',
      expired: '已过期',
      error: '检测失败',
    };
    return labels[status] || status;
  };

  if (history.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
          <History className="w-5 h-5 text-blue-600" />
          证书历史
        </h3>
        <div className="text-center py-12 text-slate-500">
          <History className="w-12 h-12 mx-auto mb-2 text-slate-300" />
          <p>暂无检测历史</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
          <History className="w-5 h-5 text-blue-600" />
          证书历史
        </h3>
        
        {selectedVersions.length === 2 && onCompare && (
          <button
            onClick={handleCompare}
            disabled={comparing}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-blue-600 to-blue-500 rounded-xl hover:from-blue-700 hover:to-blue-600 transition-all disabled:opacity-50"
          >
            <GitCompare className="w-4 h-4" />
            {comparing ? '对比中...' : '对比选中的版本'}
          </button>
        )}
      </div>

      {/* Compare Result */}
      {showCompare && compareResult.length > 0 && (
        <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl border border-blue-200">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-medium text-blue-900">变更对比</h4>
            <button
              onClick={() => setShowCompare(false)}
              className="text-blue-600 hover:text-blue-700"
            >
              收起
            </button>
          </div>
          <div className="space-y-2">
            {compareResult.map((change, idx) => (
              <div key={idx} className="flex items-start gap-2 text-sm">
                {change.oldValue ? (
                  <Minus className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                ) : (
                  <Plus className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                )}
                <div className="flex-1">
                  <span className="font-medium text-slate-900">{change.field}</span>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs rounded">
                      {change.oldValue || '(空)'}
                    </span>
                    <ArrowRight className="w-3 h-3 text-slate-400" />
                    <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded">
                      {change.newValue || '(空)'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Timeline */}
      <div className="relative">
        <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-slate-200" />
        
        <div className="space-y-4">
          {history.map((item, index) => (
            <div 
              key={item.id || index} 
              className={cn(
                'relative flex gap-4 p-4 rounded-xl transition-all duration-200',
                selectedVersions.includes(item.timestamp)
                  ? 'bg-blue-50 border-2 border-blue-300'
                  : 'bg-slate-50 hover:bg-slate-100'
              )}
            >
              {/* Selection Checkbox */}
              <label className="absolute top-4 right-4 flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedVersions.includes(item.timestamp)}
                  onChange={() => handleVersionSelect(item.timestamp)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
              </label>

              {/* Connector */}
              <div className="relative z-10 flex items-center justify-center w-8 h-8 rounded-full bg-white border-2 border-slate-200">
                <span className="text-xs font-bold text-slate-600">{index + 1}</span>
              </div>
              
              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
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
                    {getStatusLabel(item.status)}
                  </span>
                </div>
                
                {item.error ? (
                  <div className="mt-2 flex items-start gap-2 text-red-600">
                    <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <p className="text-sm">{item.error}</p>
                  </div>
                ) : (
                  <div className="mt-2 space-y-1">
                    <p className="text-sm text-slate-600">
                      颁发机构: {item.issuer || '-'}
                    </p>
                    <p className="text-sm text-slate-600">
                      有效期: {new Date(item.validFrom).toLocaleDateString('zh-CN')} - {new Date(item.validTo).toLocaleDateString('zh-CN')}
                    </p>
                    {item.changes && item.changes.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {item.changes.map((change, idx) => (
                          <span 
                            key={idx}
                            className="px-2 py-0.5 bg-amber-100 text-amber-700 text-xs rounded"
                          >
                            {change.field} 变更
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
