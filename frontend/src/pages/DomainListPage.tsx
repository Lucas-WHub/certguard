import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Upload } from 'lucide-react';
import { DomainTable } from '../components/DomainTable';
import { AddDomainModal } from '../components/AddDomainModal';
import { BatchImportModal } from '../components/BatchImportModal';
import { ExportButton } from '../components/ExportButton';
import { useDomainStore } from '../store/domainStore';
import type { CertificateStatus } from '../types';

const filterOptions: { value: CertificateStatus | null; label: string }[] = [
  { value: null, label: '全部' },
  { value: 'valid', label: '正常' },
  { value: 'expiring_soon', label: '即将过期' },
  { value: 'expired', label: '已过期' },
];

export function DomainListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { 
    domains, 
    loading, 
    page, 
    totalPages, 
    total,
    filterStatus,
    fetchDomains, 
    createDomain,
    deleteDomain,
    checkDomain,
    batchImport,
    exportDomains,
    setPage,
    setFilterStatus 
  } = useDomainStore();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  
  useEffect(() => {
    const status = searchParams.get('status') as CertificateStatus | null;
    setFilterStatus(status);
  }, [searchParams, setFilterStatus]);
  
  useEffect(() => {
    fetchDomains(page, filterStatus);
  }, [fetchDomains, page, filterStatus]);
  
  const handleFilterChange = (status: CertificateStatus | null) => {
    setFilterStatus(status);
    setPage(1);
    if (status) {
      setSearchParams({ status });
    } else {
      setSearchParams({});
    }
  };
  
  const handleDelete = async (id: string) => {
    if (confirm('确定要删除这个域名吗？')) {
      await deleteDomain(id);
    }
  };
  
  const handleCheck = async (id: string) => {
    await checkDomain(id);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">域名列表</h1>
          <p className="text-slate-500 mt-1">管理所有 SSL 证书域名</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsImportModalOpen(true)}
            className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-all"
          >
            <Upload className="w-4 h-4" />
            批量导入
          </button>
          <ExportButton onExport={exportDomains} disabled={domains.length === 0} />
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-blue-600/25 btn-glow btn-press"
          >
            <Plus className="w-4 h-4" />
            添加域名
          </button>
        </div>
      </div>
      
      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {filterOptions.map((option) => (
          <button
            key={option.value || 'all'}
            onClick={() => handleFilterChange(option.value)}
            className={`
              px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200
              ${filterStatus === option.value
                ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-500/25'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:border-slate-300'
              }
            `}
          >
            {option.label}
          </button>
        ))}
      </div>
      
      {/* Table */}
      <DomainTable
        domains={domains}
        loading={loading}
        onDelete={handleDelete}
        onCheck={handleCheck}
      />
      
      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-500">
            共 <span className="font-semibold text-slate-700">{total}</span> 条记录，
            第 <span className="font-semibold text-slate-700">{page}</span>/{totalPages} 页
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(page - 1)}
              disabled={page === 1}
              className="px-4 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              上一页
            </button>
            <button
              onClick={() => setPage(page + 1)}
              disabled={page === totalPages}
              className="px-4 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              下一页
            </button>
          </div>
        </div>
      )}
      
      {/* Add Modal */}
      <AddDomainModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={createDomain}
        loading={loading}
      />
      
      {/* Batch Import Modal */}
      <BatchImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={batchImport}
        loading={loading}
      />
    </div>
  );
}
