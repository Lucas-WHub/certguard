import axios from 'axios';
import type { 
  Domain, 
  Certificate, 
  DetectionHistory, 
  AlertRecord, 
  AlertSettings,
  DashboardStats,
  PaginatedResponse,
  CertificateStatus,
  BatchImportResult,
  ExportOptions
} from '../types';

const api = axios.create({
  baseURL: 'http://8.135.17.125:9090',
  timeout: 10000,
});

export const dashboardApi = {
  getStats: async (): Promise<DashboardStats> => {
    const { data } = await api.get<DashboardStats>('/api/dashboard/stats');
    return data;
  },
  
  getExpiringDomains: async (days: number = 30): Promise<Domain[]> => {
    const { data } = await api.get<Domain[]>(`/api/dashboard/expiring?days=${days}`);
    return data;
  },
};

export const domainApi = {
  list: async (
    page: number = 1, 
    pageSize: number = 10, 
    status?: CertificateStatus
  ): Promise<PaginatedResponse<Domain>> => {
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (status) params.append('status', status);
    const { data } = await api.get<PaginatedResponse<Domain>>(`/api/domains?${params}`);
    return data;
  },
  
  get: async (id: string): Promise<Certificate> => {
    const { data } = await api.get<Certificate>(`/api/domains/${id}`);
    return data;
  },
  
  create: async (domain: { 
    domain: string; 
    validationMethod: 'http' | 'dns';
    certificateFile?: File;
  }): Promise<Domain> => {
    const formData = new FormData();
    formData.append('domain', domain.domain);
    formData.append('validation_method', domain.validationMethod);
    if (domain.certificateFile) {
      formData.append('certificate_file', domain.certificateFile);
    }
    const { data } = await api.post<Domain>('/api/domains', formData);
    return data;
  },
  
  update: async (id: string, domain: Partial<Domain>): Promise<Domain> => {
    const { data } = await api.put<Domain>(`/api/domains/${id}`, domain);
    return data;
  },
  
  delete: async (id: string): Promise<void> => {
    await api.delete(`/api/domains/${id}`);
  },
  
  check: async (id: string): Promise<Certificate> => {
    const { data } = await api.post<Certificate>(`/api/domains/${id}/check`);
    return data;
  },
  
  // Batch operations
  batchImport: async (file: File): Promise<BatchImportResult> => {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await api.post<BatchImportResult>('/api/domains/batch-import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return data;
  },
  
  exportDomains: async (options: ExportOptions): Promise<Blob> => {
    const { data } = await api.post('/api/domains/export', options, {
      responseType: 'blob'
    });
    return data;
  },
  
  // SSL details
  getSSLDetails: async (id: string): Promise<Certificate> => {
    const { data } = await api.get<Certificate>(`/api/domains/${id}/ssl-details`);
    return data;
  },
  
  // Domain health
  getDomainHealth: async (id: string): Promise<Certificate> => {
    const { data } = await api.get<Certificate>(`/api/domains/${id}/health`);
    return data;
  },
};

export const historyApi = {
  getByDomain: async (domainId: string): Promise<DetectionHistory[]> => {
    const { data } = await api.get<DetectionHistory[]>(`/api/domains/${domainId}/history`);
    return data;
  },
  
  compareVersions: async (domainId: string, version1: string, version2: string): Promise<{
    changes: { field: string; oldValue: string; newValue: string }[];
  }> => {
    const { data } = await api.get(`/api/domains/${domainId}/history/compare`, {
      params: { v1: version1, v2: version2 }
    });
    return data;
  },
};

export const alertApi = {
  getRecords: async (domainId?: string): Promise<AlertRecord[]> => {
    const params = domainId ? `?domain_id=${domainId}` : '';
    const { data } = await api.get<AlertRecord[]>(`/api/alerts${params}`);
    return data;
  },
  
  getSettings: async (): Promise<AlertSettings> => {
    const { data } = await api.get<AlertSettings>('/api/alerts/settings');
    return data;
  },
  
  updateSettings: async (settings: Partial<AlertSettings>): Promise<AlertSettings> => {
    const { data } = await api.put<AlertSettings>('/api/alerts/settings', settings);
    return data;
  },
};

export default api;
