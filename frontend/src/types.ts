export interface LocationCreate {
  city: string;
  timezone: string;
  label?: string | null;
}
export interface LocationUpdate {
  city?: string;
  timezone?: string;
  label?: string | null;
}
export interface LocationResponse {
  id: string;
  city: string;
  timezone: string;
  label: string | null;
  utc_offset: string;
  is_dst: boolean;
  created_at: string;
  updated_at: string;
}
export interface LocationListResponse {
  items: LocationResponse[];
  total: number;
}
export interface LocationListParams {
  search?: string;
  sort_by?: 'city' | 'timezone' | 'created_at';
  order?: 'asc' | 'desc';
}
export interface BulkImportRequest {
  format: 'csv' | 'json';
  data: string;
}
export interface BulkImportError {
  row: number;
  message: string;
}
export interface BulkImportResponse {
  imported_count: number;
  skipped_count: number;
  errors: BulkImportError[];
}
export interface ImportValidationError {
  row: number;
  field: string;
  message: string;
}
export interface ImportValidationResponse {
  valid: boolean;
  total_rows: number;
  valid_rows: number;
  invalid_rows: number;
  preview: LocationCreate[];
  errors: ImportValidationError[];
}
export interface AdminLoginRequest {
  password: string;
}
export interface AdminLoginResponse {
  message: string;
  expires_at: string;
}
export interface AdminSessionResponse {
  authenticated: boolean;
  expires_at: string | null;
}
export interface AuditLogResponse {
  id: string;
  action_type: 'create' | 'update' | 'delete' | 'bulk_import' | 'login' | 'logout';
  entity_type: string;
  entity_name: string | null;
  ip_address: string;
  details: string | null;
  created_at: string;
}
export interface AuditLogListResponse {
  items: AuditLogResponse[];
  total: number;
}
export interface TimezoneListResponse {
  timezones: string[];
}
export interface HealthResponse {
  status: string;
  timestamp: string;
}
export const FORMAT_OPTIONS = ['csv', 'json'] as const;
export type FormatType = typeof FORMAT_OPTIONS[number];
export const ACTION_TYPE_OPTIONS = ['create', 'update', 'delete', 'bulk_import', 'login', 'logout'] as const;
export type ActionType = typeof ACTION_TYPE_OPTIONS[number];
export const SORT_BY_OPTIONS = ['city', 'timezone', 'created_at'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];