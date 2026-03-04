import { create } from 'zustand';
import type { 
  Domain, 
  Certificate, 
  AlertSettings, 
  DashboardStats,
  DetectionHistory,
  AlertRecord,
  CertificateStatus,
  BatchImportResult,
  ExportOptions,
  CertificateChange
} from '../types';
import { domainApi, dashboardApi, alertApi, historyApi } from '../api';

interface DomainState {
  domains: Domain[];
  currentDomain: Certificate | null;
  history: DetectionHistory[];
  alertRecords: AlertRecord[];
  alertSettings: AlertSettings | null;
  stats: DashboardStats | null;
  loading: boolean;
  error: string | null;
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  filterStatus: CertificateStatus | null;
  
  // Actions
  fetchDomains: (page?: number, status?: CertificateStatus | null) => Promise<void>;
  fetchDomain: (id: string) => Promise<void>;
  createDomain: (data: { domain: string; validationMethod: 'http' | 'dns'; certificateFile?: File }) => Promise<void>;
  updateDomain: (id: string, data: Partial<Domain>) => Promise<void>;
  deleteDomain: (id: string) => Promise<void>;
  checkDomain: (id: string) => Promise<void>;
  fetchStats: () => Promise<void>;
  fetchExpiringDomains: (days?: number) => Promise<Domain[]>;
  fetchHistory: (domainId: string) => Promise<void>;
  fetchAlertRecords: (domainId?: string) => Promise<void>;
  fetchAlertSettings: () => Promise<void>;
  updateAlertSettings: (settings: Partial<AlertSettings>) => Promise<void>;
  
  // New actions
  batchImport: (file: File) => Promise<BatchImportResult>;
  exportDomains: (options: ExportOptions) => Promise<Blob>;
  fetchSSLDetails: (id: string) => Promise<void>;
  fetchDomainHealth: (id: string) => Promise<void>;
  compareHistoryVersions: (domainId: string, v1: string, v2: string) => Promise<CertificateChange[]>;
  
  setPage: (page: number) => void;
  setFilterStatus: (status: CertificateStatus | null) => void;
}

export const useDomainStore = create<DomainState>((set, get) => ({
  domains: [],
  currentDomain: null,
  history: [],
  alertRecords: [],
  alertSettings: null,
  stats: null,
  loading: false,
  error: null,
  page: 1,
  pageSize: 10,
  total: 0,
  totalPages: 0,
  filterStatus: null,

  fetchDomains: async (page = 1, status = null) => {
    set({ loading: true, error: null });
    try {
      const { pageSize } = get();
      const result = await domainApi.list(page, pageSize, status || undefined);
      set({ 
        domains: result.items, 
        total: result.total, 
        totalPages: result.totalPages,
        page: result.page,
        loading: false 
      });
    } catch (err) {
      set({ error: 'Failed to fetch domains', loading: false });
    }
  },

  fetchDomain: async (id: string) => {
    set({ loading: true, error: null });
    try {
      const domain = await domainApi.get(id);
      set({ currentDomain: domain, loading: false });
    } catch (err) {
      set({ error: 'Failed to fetch domain details', loading: false });
    }
  },

  createDomain: async (data) => {
    set({ loading: true, error: null });
    try {
      await domainApi.create(data);
      await get().fetchDomains(get().page, get().filterStatus);
      await get().fetchStats();
    } catch (err) {
      set({ error: 'Failed to create domain', loading: false });
      throw err;
    }
  },

  updateDomain: async (id, data) => {
    set({ loading: true, error: null });
    try {
      await domainApi.update(id, data);
      await get().fetchDomains(get().page, get().filterStatus);
    } catch (err) {
      set({ error: 'Failed to update domain', loading: false });
      throw err;
    }
  },

  deleteDomain: async (id) => {
    set({ loading: true, error: null });
    try {
      await domainApi.delete(id);
      await get().fetchDomains(get().page, get().filterStatus);
      await get().fetchStats();
    } catch (err) {
      set({ error: 'Failed to delete domain', loading: false });
      throw err;
    }
  },

  checkDomain: async (id) => {
    set({ loading: true, error: null });
    try {
      await domainApi.check(id);
      await get().fetchDomains(get().page, get().filterStatus);
      await get().fetchStats();
    } catch (err) {
      set({ error: 'Failed to check domain', loading: false });
      throw err;
    }
  },

  fetchStats: async () => {
    try {
      const stats = await dashboardApi.getStats();
      set({ stats });
    } catch (err) {
      console.error('Failed to fetch stats');
    }
  },

  fetchExpiringDomains: async (days = 30) => {
    try {
      const domains = await dashboardApi.getExpiringDomains(days);
      return domains;
    } catch (err) {
      console.error('Failed to fetch expiring domains');
      return [];
    }
  },

  fetchHistory: async (domainId) => {
    try {
      const history = await historyApi.getByDomain(domainId);
      set({ history });
    } catch (err) {
      console.error('Failed to fetch history');
    }
  },

  fetchAlertRecords: async (domainId) => {
    try {
      const records = await alertApi.getRecords(domainId);
      set({ alertRecords: records });
    } catch (err) {
      console.error('Failed to fetch alert records');
    }
  },

  fetchAlertSettings: async () => {
    try {
      const settings = await alertApi.getSettings();
      set({ alertSettings: settings });
    } catch (err) {
      console.error('Failed to fetch alert settings');
    }
  },

  updateAlertSettings: async (settings) => {
    set({ loading: true, error: null });
    try {
      const updated = await alertApi.updateSettings(settings);
      set({ alertSettings: updated, loading: false });
    } catch (err) {
      set({ error: 'Failed to update alert settings', loading: false });
      throw err;
    }
  },

  // New actions
  batchImport: async (file) => {
    set({ loading: true, error: null });
    try {
      const result = await domainApi.batchImport(file);
      await get().fetchDomains(get().page, get().filterStatus);
      await get().fetchStats();
      set({ loading: false });
      return result;
    } catch (err) {
      set({ error: 'Failed to import domains', loading: false });
      throw err;
    }
  },

  exportDomains: async (options) => {
    try {
      const blob = await domainApi.exportDomains(options);
      return blob;
    } catch (err) {
      console.error('Failed to export domains');
      throw err;
    }
  },

  fetchSSLDetails: async (id) => {
    set({ loading: true, error: null });
    try {
      const domain = await domainApi.getSSLDetails(id);
      set({ currentDomain: domain, loading: false });
    } catch (err) {
      set({ error: 'Failed to fetch SSL details', loading: false });
    }
  },

  fetchDomainHealth: async (id) => {
    set({ loading: true, error: null });
    try {
      const domain = await domainApi.getDomainHealth(id);
      set({ currentDomain: domain, loading: false });
    } catch (err) {
      set({ error: 'Failed to fetch domain health', loading: false });
    }
  },

  compareHistoryVersions: async (domainId, v1, v2) => {
    try {
      const result = await historyApi.compareVersions(domainId, v1, v2);
      return result.changes;
    } catch (err) {
      console.error('Failed to compare versions');
      throw err;
    }
  },

  setPage: (page) => set({ page }),
  setFilterStatus: (status) => set({ filterStatus: status }),
}));
