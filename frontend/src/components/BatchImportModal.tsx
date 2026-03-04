import { useState } from 'react';
import { 
  Upload, 
  FileSpreadsheet, 
  AlertCircle, 
  CheckCircle, 
  X,
  Download,
  Loader2
} from 'lucide-react';
import { cn } from '../lib/utils';
import type { BatchImportResult } from '../types';

interface BatchImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (file: File) => Promise<BatchImportResult>;
  loading?: boolean;
}

const sampleCSV = `domain,validation_method
example.com,http
test.org,dns`;

export function BatchImportModal({ 
  isOpen, 
  onClose, 
  onImport, 
  loading 
}: BatchImportModalProps) {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [result, setResult] = useState<BatchImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      validateAndSetFile(files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files[0]) {
      validateAndSetFile(files[0]);
    }
  };

  const validateAndSetFile = (file: File) => {
    setError(null);
    setResult(null);
    
    if (!file.name.endsWith('.csv')) {
      setError('请上传 CSV 格式文件');
      return;
    }
    setSelectedFile(file);
  };

  const handleImport = async () => {
    if (!selectedFile) return;
    
    try {
      const res = await onImport(selectedFile);
      setResult(res);
    } catch (err) {
      setError('导入失败，请检查文件格式');
    }
  };

  const handleClose = () => {
    setSelectedFile(null);
    setResult(null);
    setError(null);
    onClose();
  };

  const downloadTemplate = () => {
    const blob = new Blob([sampleCSV], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'certguard_import_template.csv';
    link.click();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={handleClose} />
      
      <div className="relative min-h-full flex items-center justify-center p-4">
        <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg transform transition-all">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
            <h3 className="text-lg font-semibold text-slate-900">批量导入域名</h3>
            <button
              onClick={handleClose}
              className="p-2 rounded-xl hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5 text-slate-500" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-4">
            {result ? (
              // Result view
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl border border-green-200">
                  <CheckCircle className="w-6 h-6 text-green-600" />
                  <div>
                    <p className="font-medium text-green-900">导入完成</p>
                    <p className="text-sm text-green-700">
                      成功: {result.success} 个，失败: {result.failed} 个
                    </p>
                  </div>
                </div>
                
                {result.errors.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-slate-700">失败详情:</p>
                    <div className="max-h-40 overflow-y-auto space-y-1">
                      {result.errors.map((err, idx) => (
                        <div key={idx} className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">
                          {err.domain}: {err.message}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                <button
                  onClick={handleClose}
                  className="w-full py-3 bg-gradient-to-r from-blue-600 to-blue-500 text-white font-medium rounded-xl hover:from-blue-700 hover:to-blue-600 transition-all"
                >
                  完成
                </button>
              </div>
            ) : (
              // Upload view
              <>
                <div
                  className={cn(
                    'relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200',
                    dragActive 
                      ? 'border-blue-500 bg-blue-50' 
                      : selectedFile 
                        ? 'border-green-500 bg-green-50'
                        : 'border-slate-300 hover:border-slate-400'
                  )}
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                >
                  {selectedFile ? (
                    <div className="flex flex-col items-center gap-2">
                      <FileSpreadsheet className="w-12 h-12 text-green-600" />
                      <p className="font-medium text-slate-900">{selectedFile.name}</p>
                      <p className="text-sm text-slate-500">
                        {(selectedFile.size / 1024).toFixed(1)} KB
                      </p>
                      <button
                        onClick={() => setSelectedFile(null)}
                        className="text-sm text-blue-600 hover:text-blue-700"
                      >
                        重新选择
                      </button>
                    </div>
                  ) : (
                    <>
                      <Upload className="w-12 h-12 mx-auto text-slate-400 mb-3" />
                      <p className="text-slate-600 mb-2">
                        拖拽 CSV 文件到此处，或点击选择
                      </p>
                      <input
                        type="file"
                        accept=".csv"
                        onChange={handleFileChange}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                    </>
                  )}
                </div>

                {error && (
                  <div className="flex items-center gap-2 p-3 bg-red-50 text-red-700 rounded-xl text-sm">
                    <AlertCircle className="w-4 h-4" />
                    {error}
                  </div>
                )}

                <div className="flex items-center justify-between pt-2">
                  <button
                    onClick={downloadTemplate}
                    className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700"
                  >
                    <Download className="w-4 h-4" />
                    下载模板
                  </button>
                  
                  <p className="text-xs text-slate-500">
                    支持 CSV 格式，每行一个域名
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Footer */}
          {!result && (
            <div className="px-6 py-4 border-t border-slate-200 flex gap-3">
              <button
                onClick={handleClose}
                className="flex-1 py-2.5 text-sm font-medium text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleImport}
                disabled={!selectedFile || loading}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-medium text-white bg-gradient-to-r from-blue-600 to-blue-500 rounded-xl hover:from-blue-700 hover:to-blue-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                开始导入
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
