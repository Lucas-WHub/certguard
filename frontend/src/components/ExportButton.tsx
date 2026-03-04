import { useState, useRef } from 'react';
import { 
  Download, 
  FileSpreadsheet, 
  FileJson, 
  FileText,
  ChevronDown,
  Loader2,
  Check
} from 'lucide-react';
import { cn } from '../lib/utils';
import type { ExportOptions } from '../types';

interface ExportButtonProps {
  onExport: (options: ExportOptions) => Promise<Blob>;
  disabled?: boolean;
}

const formatOptions = [
  { value: 'csv', label: 'CSV', icon: FileSpreadsheet, description: '适合 Excel 打开' },
  { value: 'json', label: 'JSON', icon: FileJson, description: '适合程序处理' },
  { value: 'xlsx', label: 'Excel', icon: FileText, description: '适合复杂报表' },
];

export function ExportButton({ onExport, disabled }: ExportButtonProps) {
  const [showDropdown, setShowDropdown] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exported, setExported] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleExport = async (format: 'csv' | 'json' | 'xlsx') => {
    setExporting(true);
    setShowDropdown(false);
    
    try {
      const blob = await onExport({
        format,
        fields: ['domain', 'status', 'issuer', 'validFrom', 'validTo', 'daysUntilExpiry'],
      });
      
      // Download the file
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `certguard_export_${new Date().toISOString().split('T')[0]}.${format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      setExported(true);
      timeoutRef.current = setTimeout(() => setExported(false), 2000);
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        disabled={disabled || exporting}
        className={cn(
          'flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-xl transition-all duration-200',
          exported
            ? 'bg-green-50 text-green-700 border border-green-200'
            : 'text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300',
          (disabled || exporting) && 'opacity-50 cursor-not-allowed'
        )}
      >
        {exporting ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : exported ? (
          <Check className="w-4 h-4" />
        ) : (
          <Download className="w-4 h-4" />
        )}
        {exported ? '导出成功' : exporting ? '导出中...' : '导出'}
        {!exporting && !exported && (
          <ChevronDown className={cn(
            'w-4 h-4 transition-transform',
            showDropdown && 'rotate-180'
          )} />
        )}
      </button>

      {showDropdown && (
        <>
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setShowDropdown(false)}
          />
          <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden z-50">
            <div className="p-2">
              <p className="px-3 py-2 text-xs text-slate-500 font-medium">
                选择导出格式
              </p>
              {formatOptions.map((option) => {
                const Icon = option.icon;
                return (
                  <button
                    key={option.value}
                    onClick={() => handleExport(option.value as 'csv' | 'json' | 'xlsx')}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-slate-50 transition-colors text-left"
                  >
                    <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
                      <Icon className="w-4 h-4 text-slate-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900">{option.label}</p>
                      <p className="text-xs text-slate-500">{option.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
