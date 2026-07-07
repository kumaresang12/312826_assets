export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface UserRequest {
  email: string;
  first_name: string;
  last_name: string;
  role: 'admin' | 'user' | 'viewer';
  status?: 'active' | 'inactive';
  phone?: string | null;
  department?: string | null;
}

export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: 'admin' | 'user' | 'viewer';
  status: 'active' | 'inactive';
  phone: string | null;
  department: string | null;
  last_login: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserListParams {
  search?: string;
  role?: 'admin' | 'user' | 'viewer';
  status?: 'active' | 'inactive';
  page?: number;
  page_size?: number;
}

export interface UserListResponse {
  users: UserResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface SettingRequest {
  value: string;
}

export interface SettingResponse {
  key: string;
  value: string;
  category: 'system' | 'security' | 'notifications' | 'integrations';
  description: string;
  is_sensitive: boolean;
  updated_at: string;
}

export interface SettingListParams {
  category?: 'system' | 'security' | 'notifications' | 'integrations';
}

export interface MetricsResponse {
  total_users: number;
  active_users: number;
  total_reports: number;
  system_uptime: number;
  storage_used_gb?: number;
  period?: '1d' | '7d' | '30d' | '90d';
}

export interface MetricsParams {
  period?: '1d' | '7d' | '30d' | '90d';
}

export interface ReportRequest {
  name: string;
  category: 'system' | 'user' | 'security';
  date_range_start: string;
  date_range_end: string;
  filters?: Record<string, unknown> | null;
}

export interface ReportResponse {
  id: string;
  name: string;
  category: 'system' | 'user' | 'security';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  date_range_start: string;
  date_range_end: string;
  filters: Record<string, unknown> | null;
  file_size_bytes: number | null;
  row_count: number | null;
  created_at: string;
  updated_at: string;
}

export interface ReportListParams {
  category?: 'system' | 'user' | 'security';
  page?: number;
  page_size?: number;
}

export interface ReportListResponse {
  reports: ReportResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DownloadParams {
  format?: 'csv' | 'pdf' | 'xlsx';
}

export const ROLE_OPTIONS = ['admin', 'user', 'viewer'] as const;
export type Role = typeof ROLE_OPTIONS[number];

export const STATUS_OPTIONS = ['active', 'inactive'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const CATEGORY_OPTIONS = ['system', 'security', 'notifications', 'integrations'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];

export const REPORT_CATEGORY_OPTIONS = ['system', 'user', 'security'] as const;
export type ReportCategory = typeof REPORT_CATEGORY_OPTIONS[number];

export const REPORT_STATUS_OPTIONS = ['pending', 'processing', 'completed', 'failed'] as const;
export type ReportStatus = typeof REPORT_STATUS_OPTIONS[number];

export const PERIOD_OPTIONS = ['1d', '7d', '30d', '90d'] as const;
export type Period = typeof PERIOD_OPTIONS[number];

export const FORMAT_OPTIONS = ['csv', 'pdf', 'xlsx'] as const;
export type Format = typeof FORMAT_OPTIONS[number];