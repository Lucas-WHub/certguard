export type CertificateStatus = 'valid' | 'expiring_soon' | 'expired' | 'error';

export interface Certificate {
  id: string;
  domain: string;
  status: CertificateStatus;
  issuer: string;
  validFrom: string;
  validTo: string;
  daysUntilExpiry: number;
  subject: string;
  serialNumber: string;
  signatureAlgorithm: string;
  certificateChain: CertificateInfo[];
  // Enhanced fields
  fingerprint?: string;
  fingerprintSHA256?: string;
  san?: string[];
  keyInfo?: KeyInfo;
  sslGrade?: SSLGrade;
  sslDetails?: SSLDetails;
  domainHealth?: DomainHealth;
}

export interface KeyInfo {
  type: string;
  size: number;
  algorithm: string;
}

export interface SSLGrade {
  grade: 'A+' | 'A' | 'A-' | 'B' | 'C' | 'D' | 'E' | 'F' | 'T' | 'M';
  score: number;
  issues: string[];
}

export interface SSLDetails {
  protocol: string;
  cipherSuite: string;
  keyExchange: string;
  certificateDetails: CertificateDetails;
}

export interface CertificateDetails {
  version: string;
  signatureAlgorithm: string;
  extensions: string[];
}

export interface DomainHealth {
  httpStatus: number;
  responseTime: number;
  redirectChain: RedirectInfo[];
  hsts: HSTSInfo;
  serverInfo: string;
}

export interface RedirectInfo {
  url: string;
  statusCode: number;
}

export interface HSTSInfo {
  enabled: boolean;
  maxAge?: number;
  includeSubDomains?: boolean;
  preload?: boolean;
}

export interface CertificateInfo {
  subject: string;
  issuer: string;
  validFrom: string;
  validTo: string;
  serialNumber: string;
}

export interface Domain {
  id: string;
  domain: string;
  status: CertificateStatus;
  issuer: string;
  validFrom: string;
  validTo: string;
  daysUntilExpiry: number;
  lastChecked: string;
  alertEnabled: boolean;
  alertDays: number[];
}

export interface DetectionHistory {
  id: string;
  domainId: string;
  timestamp: string;
  status: CertificateStatus;
  issuer: string;
  validFrom: string;
  validTo: string;
  error?: string;
  // Certificate comparison fields
  changes?: CertificateChange[];
  fingerprint?: string;
  san?: string[];
}

export interface CertificateChange {
  field: string;
  oldValue: string;
  newValue: string;
}

export interface AlertRecord {
  id: string;
  domainId: string;
  domain: string;
  timestamp: string;
  alertType: 'expiry_warning' | 'expired' | 'error';
  message: string;
}

export interface AlertSettings {
  id: string;
  emailEnabled: boolean;
  email: string;
  webhookEnabled: boolean;
  webhookUrl: string;
  alertDays: number[];
  // New advanced settings
  alertThresholds?: AlertThreshold[];
  notificationChannels?: NotificationChannel[];
}

export interface AlertThreshold {
  days: number;
  enabled: boolean;
  type: 'warning' | 'critical';
}

export interface NotificationChannel {
  id: string;
  type: 'email' | 'webhook' | 'dingtalk' | 'wecom' | 'slack';
  name: string;
  enabled: boolean;
  config: Record<string, string>;
}

export interface DashboardStats {
  total: number;
  valid: number;
  expiringSoon: number;
  expired: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface BatchImportResult {
  success: number;
  failed: number;
  errors: { domain: string; message: string }[];
}

export interface ExportOptions {
  format: 'csv' | 'json' | 'xlsx';
  fields: string[];
  includeHistory?: boolean;
}
