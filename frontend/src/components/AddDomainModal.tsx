import { useState } from 'react';
import { X, Upload, Globe, CheckCircle } from 'lucide-react';
import { cn } from '../lib/utils';

interface AddDomainModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: { 
    domain: string; 
    validationMethod: 'http' | 'dns';
    certificateFile?: File;
  }) => Promise<void>;
  loading?: boolean;
}

export function AddDomainModal({ isOpen, onClose, onSubmit, loading }: AddDomainModalProps) {
  const [domain, setDomain] = useState('');
  const [validationMethod, setValidationMethod] = useState<'http' | 'dns'>('http');
  const [certificateFile, setCertificateFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!domain.trim()) {
      setError('请输入域名');
      return;
    }
    
    try {
      await onSubmit({
        domain: domain.trim(),
        validationMethod,
        certificateFile: certificateFile || undefined,
      });
      // Reset form
      setDomain('');
      setValidationMethod('http');
      setCertificateFile(null);
      onClose();
    } catch (err) {
      setError('添加域名失败，请重试');
    }
  };
  
  if (!isOpen) return null;
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm animate-fade-in" 
        onClick={onClose} 
      />
      
      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 scale-in overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-xl">
              <Globe className="w-5 h-5 text-blue-600" />
            </div>
            <h2 className="text-lg font-semibold text-slate-900">添加域名</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-4 rounded-xl bg-gradient-to-r from-red-50 to-rose-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
              <span className="w-1 h-4 rounded-full bg-red-500" />
              {error}
            </div>
          )}
          
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-700">
              域名 <span className="text-red-500">*</span>
            </label>
            <textarea
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="支持批量粘贴，每行一个域名&#10;例如:&#10;example.com&#10;www.example.com"
              className="w-full px-4 py-3.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all duration-200 resize-none bg-slate-50/50"
              rows={4}
            />
            <p className="text-xs text-slate-500">
              支持批量添加，每行一个域名
            </p>
          </div>
          
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-700">
              验证方式
            </label>
            <div className="flex gap-3">
              <label className={cn(
                'flex-1 flex items-center justify-center gap-2 p-4 rounded-xl border-2 cursor-pointer transition-all duration-200',
                validationMethod === 'http' 
                  ? 'border-blue-500 bg-gradient-to-r from-blue-50 to-cyan-50 text-blue-700' 
                  : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              )}>
                <input
                  type="radio"
                  name="validationMethod"
                  value="http"
                  checked={validationMethod === 'http'}
                  onChange={() => setValidationMethod('http')}
                  className="sr-only"
                />
                <span className="text-sm font-semibold">HTTP 验证</span>
              </label>
              <label className={cn(
                'flex-1 flex items-center justify-center gap-2 p-4 rounded-xl border-2 cursor-pointer transition-all duration-200',
                validationMethod === 'dns' 
                  ? 'border-blue-500 bg-gradient-to-r from-blue-50 to-cyan-50 text-blue-700' 
                  : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              )}>
                <input
                  type="radio"
                  name="validationMethod"
                  value="dns"
                  checked={validationMethod === 'dns'}
                  onChange={() => setValidationMethod('dns')}
                  className="sr-only"
                />
                <span className="text-sm font-semibold">DNS 验证</span>
              </label>
            </div>
          </div>
          
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-700">
              手动上传证书 <span className="text-slate-400 font-normal">(可选)</span>
            </label>
            <label className={cn(
              "flex items-center justify-center gap-3 p-5 border-2 border-dashed rounded-xl cursor-pointer transition-all duration-200",
              certificateFile 
                ? "border-green-300 bg-green-50" 
                : "border-slate-300 hover:border-blue-400 hover:bg-blue-50/50"
            )}>
              <input
                type="file"
                accept=".pem,.crt,.cer,.p12,.pfx"
                onChange={(e) => setCertificateFile(e.target.files?.[0] || null)}
                className="hidden"
              />
              {certificateFile ? (
                <>
                  <CheckCircle className="w-6 h-6 text-green-600" />
                  <div className="text-left">
                    <p className="text-sm font-medium text-green-700">{certificateFile.name}</p>
                    <p className="text-xs text-green-600">点击更换文件</p>
                  </div>
                </>
              ) : (
                <>
                  <Upload className="w-6 h-6 text-slate-400" />
                  <span className="text-sm text-slate-500">
                    点击上传证书文件
                  </span>
                </>
              )}
            </label>
            <p className="text-xs text-slate-500">
              支持 .pem, .crt, .cer, .p12, .pfx 格式
            </p>
          </div>
          
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-all duration-200"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-3 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-blue-500 rounded-xl hover:from-blue-700 hover:to-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg shadow-blue-600/25 btn-press"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  添加中...
                </span>
              ) : (
                '添加域名'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
