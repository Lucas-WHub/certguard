import { 
  Shield, 
  Lock, 
  AlertTriangle, 
  XCircle,
  Server,
  Key
} from 'lucide-react';
import { cn } from '../lib/utils';
import type { SSLGrade, SSLDetails } from '../types';

interface SSLGradeCardProps {
  sslGrade: SSLGrade;
  sslDetails?: SSLDetails;
}

const gradeColors: Record<string, { bg: string; text: string; border: string }> = {
  'A+': { bg: 'from-green-500 to-emerald-500', text: 'text-white', border: 'border-green-500' },
  'A': { bg: 'from-green-500 to-emerald-500', text: 'text-white', border: 'border-green-500' },
  'A-': { bg: 'from-green-400 to-emerald-400', text: 'text-white', border: 'border-green-400' },
  'B': { bg: 'from-blue-500 to-cyan-500', text: 'text-white', border: 'border-blue-500' },
  'C': { bg: 'from-yellow-500 to-amber-500', text: 'text-white', border: 'border-yellow-500' },
  'D': { bg: 'from-orange-500 to-orange-400', text: 'text-white', border: 'border-orange-500' },
  'E': { bg: 'from-red-500 to-rose-500', text: 'text-white', border: 'border-red-500' },
  'F': { bg: 'from-red-600 to-red-700', text: 'text-white', border: 'border-red-600' },
  'T': { bg: 'from-slate-500 to-slate-600', text: 'text-white', border: 'border-slate-500' },
  'M': { bg: 'from-red-700 to-red-800', text: 'text-white', border: 'border-red-700' },
};

const gradeLabels: Record<string, string> = {
  'A+': '卓越',
  'A': '优秀',
  'A-': '很好',
  'B': '良好',
  'C': '一般',
  'D': '较差',
  'E': '很差',
  'F': '不及格',
  'T': '可信度问题',
  'M': '恶意软件',
};

export function SSLGradeCard({ sslGrade, sslDetails }: SSLGradeCardProps) {
  const colors = gradeColors[sslGrade.grade] || gradeColors['F'];
  const label = gradeLabels[sslGrade.grade] || '未知';

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      {/* Grade Header */}
      <div className={cn(
        'p-6 bg-gradient-to-r text-center',
        colors.bg
      )}>
        <div className="flex items-center justify-center gap-3">
          {sslGrade.grade === 'A+' || sslGrade.grade === 'A' ? (
            <Shield className="w-10 h-10" />
          ) : sslGrade.grade === 'F' || sslGrade.grade === 'T' ? (
            <XCircle className="w-10 h-10" />
          ) : (
            <AlertTriangle className="w-10 h-10" />
          )}
          <div className="text-left">
            <div className="flex items-baseline gap-2">
              <span className="text-5xl font-bold">{sslGrade.grade}</span>
              <span className="text-xl opacity-90">/ A+</span>
            </div>
            <p className="text-lg font-medium opacity-90">{label}</p>
          </div>
        </div>
        
        {/* Score Bar */}
        <div className="mt-4">
          <div className="flex justify-between text-sm mb-1 opacity-80">
            <span>安全得分</span>
            <span>{sslGrade.score}/100</span>
          </div>
          <div className="w-full h-2 bg-white/30 rounded-full overflow-hidden">
            <div 
              className="h-full bg-white rounded-full transition-all duration-500"
              style={{ width: `${sslGrade.score}%` }}
            />
          </div>
        </div>
      </div>

      {/* Issues */}
      {sslGrade.issues.length > 0 && (
        <div className="p-4 border-t border-slate-200 bg-red-50">
          <p className="text-sm font-medium text-red-800 mb-2">安全问题:</p>
          <ul className="space-y-1">
            {sslGrade.issues.map((issue, idx) => (
              <li key={idx} className="flex items-start gap-2 text-sm text-red-700">
                <XCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                {issue}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Details */}
      {sslDetails && (
        <div className="p-4 space-y-4">
          <h4 className="font-semibold text-slate-900">详细信息</h4>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl">
              <Server className="w-5 h-5 text-slate-400 mt-0.5" />
              <div>
                <p className="text-xs text-slate-500">协议</p>
                <p className="text-sm font-medium text-slate-900">{sslDetails.protocol}</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl">
              <Lock className="w-5 h-5 text-slate-400 mt-0.5" />
              <div>
                <p className="text-xs text-slate-500">密码套件</p>
                <p className="text-sm font-medium text-slate-900 font-mono truncate">
                  {sslDetails.cipherSuite}
                </p>
              </div>
            </div>
            
            <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl sm:col-span-2">
              <Key className="w-5 h-5 text-slate-400 mt-0.5" />
              <div className="flex-1">
                <p className="text-xs text-slate-500">密钥交换</p>
                <p className="text-sm font-medium text-slate-900 font-mono">
                  {sslDetails.keyExchange}
                </p>
              </div>
            </div>
          </div>

          {/* Certificate Details */}
          <div className="pt-3 border-t border-slate-200">
            <p className="text-xs text-slate-500 mb-2">证书详情</p>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <span className="text-slate-500">版本:</span>
                <span className="ml-2 font-medium text-slate-900">{sslDetails.certificateDetails.version}</span>
              </div>
              <div>
                <span className="text-slate-500">签名算法:</span>
                <span className="ml-2 font-medium text-slate-900">{sslDetails.certificateDetails.signatureAlgorithm}</span>
              </div>
            </div>
            {sslDetails.certificateDetails.extensions.length > 0 && (
              <div className="mt-2">
                <span className="text-xs text-slate-500">扩展:</span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {sslDetails.certificateDetails.extensions.map((ext, idx) => (
                    <span 
                      key={idx} 
                      className="px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded-full"
                    >
                      {ext}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
