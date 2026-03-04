import { 
  Link2,
  Key,
  Fingerprint,
  Copy,
  Check,
  FileText
} from 'lucide-react';
import { useState } from 'react';
import { cn } from '../lib/utils';
import type { Certificate, CertificateInfo } from '../types';

interface CertificateChainProps {
  certificate: Certificate;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  
  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  
  return (
    <button
      onClick={handleCopy}
      className="p-1 rounded hover:bg-slate-100 transition-colors"
      title="复制"
    >
      {copied ? (
        <Check className="w-3.5 h-3.5 text-green-500" />
      ) : (
        <Copy className="w-3.5 h-3.5 text-slate-400" />
      )}
    </button>
  );
}

function CertificateNode({ cert, index, isRoot = false }: { 
  cert: CertificateInfo; 
  index: number; 
  isRoot?: boolean;
}) {
  return (
    <div className="relative">
      {/* Connector Line */}
      {index > 0 && (
        <div className="absolute -top-6 left-1/2 w-0.5 h-6 bg-slate-300" />
      )}
      
      <div className={cn(
        'p-4 rounded-xl border-2 transition-all duration-200 hover:shadow-md',
        isRoot 
          ? 'bg-gradient-to-r from-amber-50 to-yellow-50 border-amber-300'
          : 'bg-white border-slate-200 hover:border-blue-300'
      )}>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <div className={cn(
              'w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold',
              isRoot 
                ? 'bg-amber-200 text-amber-800'
                : 'bg-blue-100 text-blue-700'
            )}>
              {isRoot ? '★' : index + 1}
            </div>
            <div>
              <p className="font-medium text-slate-900 text-sm">
                {cert.subject || 'Unknown'}
              </p>
              <p className="text-xs text-slate-500">
                颁发者: {cert.issuer || '-'}
              </p>
            </div>
          </div>
        </div>
        
        <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500">有效期</span>
            <span className="text-slate-700">
              {new Date(cert.validFrom).toLocaleDateString('zh-CN')} - {new Date(cert.validTo).toLocaleDateString('zh-CN')}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500">序列号</span>
            <span className="text-slate-700 font-mono">{cert.serialNumber || '-'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CertificateChain({ certificate }: CertificateChainProps) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
        <Link2 className="w-5 h-5 text-blue-600" />
        证书链
      </h3>
      
      <div className="space-y-6">
        {certificate.certificateChain?.map((cert, index) => (
          <CertificateNode 
            key={index} 
            cert={cert} 
            index={index}
            isRoot={index === certificate.certificateChain.length - 1}
          />
        ))}
        
        {(!certificate.certificateChain || certificate.certificateChain.length === 0) && (
          <div className="text-center py-8 text-slate-500">
            <FileText className="w-12 h-12 mx-auto mb-2 text-slate-300" />
            <p>暂无证书链信息</p>
          </div>
        )}
      </div>
    </div>
  );
}

interface CertificateFingerprintProps {
  fingerprint?: string;
  fingerprintSHA256?: string;
}

export function CertificateFingerprint({ 
  fingerprint, 
  fingerprintSHA256 
}: CertificateFingerprintProps) {
  if (!fingerprint && !fingerprintSHA256) return null;
  
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
        <Fingerprint className="w-5 h-5 text-blue-600" />
        证书指纹
      </h3>
      
      <div className="space-y-4">
        {fingerprint && (
          <div>
            <p className="text-sm text-slate-500 mb-1">SHA-1</p>
            <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-lg">
              <code className="flex-1 text-sm font-mono text-slate-700 break-all">
                {fingerprint}
              </code>
              <CopyButton text={fingerprint} />
            </div>
          </div>
        )}
        
        {fingerprintSHA256 && (
          <div>
            <p className="text-sm text-slate-500 mb-1">SHA-256</p>
            <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-lg">
              <code className="flex-1 text-sm font-mono text-slate-700 break-all">
                {fingerprintSHA256}
              </code>
              <CopyButton text={fingerprintSHA256} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface SANListProps {
  san?: string[];
}

export function SANList({ san }: SANListProps) {
  if (!san || san.length === 0) return null;
  
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
        <FileText className="w-5 h-5 text-blue-600" />
        主题备用名称 (SAN)
        <span className="ml-2 px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full">
          {san.length}
        </span>
      </h3>
      
      <div className="flex flex-wrap gap-2">
        {san.map((name, index) => (
          <span 
            key={index}
            className="px-3 py-1.5 bg-slate-50 text-slate-700 text-sm rounded-lg border border-slate-200"
          >
            {name}
          </span>
        ))}
      </div>
    </div>
  );
}

interface KeyInfoPanelProps {
  keyInfo?: Certificate['keyInfo'];
}

export function KeyInfoPanel({ keyInfo }: KeyInfoPanelProps) {
  if (!keyInfo) return null;
  
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
        <Key className="w-5 h-5 text-blue-600" />
        密钥信息
      </h3>
      
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-3 bg-slate-50 rounded-xl">
          <p className="text-xs text-slate-500 mb-1">类型</p>
          <p className="font-medium text-slate-900">{keyInfo.type}</p>
        </div>
        
        <div className="p-3 bg-slate-50 rounded-xl">
          <p className="text-xs text-slate-500 mb-1">密钥大小</p>
          <p className="font-medium text-slate-900">{keyInfo.size} 位</p>
        </div>
        
        <div className="p-3 bg-slate-50 rounded-xl">
          <p className="text-xs text-slate-500 mb-1">算法</p>
          <p className="font-medium text-slate-900">{keyInfo.algorithm}</p>
        </div>
      </div>
    </div>
  );
}

interface EnhancedCertificateInfoProps {
  certificate: Certificate;
}

export function EnhancedCertificateInfo({ certificate }: EnhancedCertificateInfoProps) {
  return (
    <div className="space-y-6">
      <CertificateChain certificate={certificate} />
      <CertificateFingerprint 
        fingerprint={certificate.fingerprint}
        fingerprintSHA256={certificate.fingerprintSHA256}
      />
      <SANList san={certificate.san} />
      <KeyInfoPanel keyInfo={certificate.keyInfo} />
    </div>
  );
}
