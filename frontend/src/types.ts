export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface HealthResponse {
  status: string;
  timestamp: string;
  version?: string;
}
export const TIER_OPTIONS = ['free', 'standard', 'premium'] as const;
export type Tier = typeof TIER_OPTIONS[number];
export const CLIENT_STATUS_OPTIONS = ['active', 'suspended', 'revoked'] as const;
export type ClientStatus = typeof CLIENT_STATUS_OPTIONS[number];
export const SCOPE_OPTIONS = ['time:read', 'time:convert', 'admin:manage'] as const;
export type Scope = typeof SCOPE_OPTIONS[number];
export interface ClientCreateRequest {
  name: string;
  description?: string;
  tier: Tier;
  scopes?: Scope[];
  contact_email?: string;
}
export interface ClientUpdateRequest {
  name?: string;
  description?: string;
  tier?: Tier;
  scopes?: Scope[];
  status?: ClientStatus;
  contact_email?: string;
}
export interface ClientResponse {
  id: string;
  name: string;
  description: string | null;
  tier: Tier;
  status: ClientStatus;
  scopes: Scope[];
  rate_limit: number;
  requests_today: number;
  contact_email: string | null;
  last_used_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ClientCreateResponse {
  id: string;
  name: string;
  client_secret: string;
  tier: Tier;
  status: ClientStatus;
  scopes: Scope[];
  rate_limit: number;
  created_at: string;
}
export interface SecretRegenerateResponse {
  client_id: string;
  client_secret: string;
  regenerated_at: string;
}
export interface ClientListResponse {
  items: ClientResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ClientListParams {
  search?: string;
  tier?: Tier;
  status?: ClientStatus;
  sort_by?: 'name' | 'created_at' | 'tier';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ConvertRequest {
  datetime: string;
  source_timezone: string;
  target_timezone: string;
}
export interface ConvertResponse {
  source_datetime: string;
  source_timezone: string;
  target_datetime: string;
  target_timezone: string;
  utc_offset_source: string;
  utc_offset_target: string;
  is_dst_source: boolean;
  is_dst_target: boolean;
}
export interface BatchConvertRequest {
  conversions: ConvertRequest[];
}
export interface BatchConvertResultItem {
  index: number;
  success: boolean;
  result?: ConvertResponse;
  error: string | null;
}
export interface BatchConvertResponse {
  results: BatchConvertResultItem[];
  total: number;
  successful: number;
  failed: number;
}
export const REGION_OPTIONS = ['Africa', 'America', 'Antarctica', 'Asia', 'Atlantic', 'Australia', 'Europe', 'Indian', 'Pacific', 'UTC'] as const;
export type Region = typeof REGION_OPTIONS[number];
export interface TimezoneInfo {
  name: string;
  region: string;
  utc_offset: string;
  has_dst: boolean;
}
export interface TimezoneListResponse {
  timezones: TimezoneInfo[];
  total: number;
}
export interface TimezoneListParams {
  search?: string;
  region?: Region;
}
export interface TimezoneDetailResponse {
  name: string;
  region: string;
  utc_offset: string;
  utc_offset_seconds: number;
  has_dst: boolean;
  dst_offset: string | null;
  dst_start: string | null;
  dst_end: string | null;
  current_time: string;
  is_dst_active: boolean;
  abbreviation?: string;
}
export interface CurrentTimeResponse {
  timezone: string;
  datetime: string;
  utc_offset: string;
  is_dst: boolean;
  unix_timestamp: number;
  day_of_week?: string;
  week_number?: number;
}
export const AUDIT_ACTION_OPTIONS = ['token_issued', 'token_refreshed', 'token_revoked', 'conversion', 'batch_conversion', 'client_created', 'client_updated', 'client_deleted'] as const;
export type AuditAction = typeof AUDIT_ACTION_OPTIONS[number];
export const AUDIT_STATUS_OPTIONS = ['success', 'failure'] as const;
export type AuditStatus = typeof AUDIT_STATUS_OPTIONS[number];
export interface AuditLogResponse {
  id: string;
  client_id: string | null;
  client_name: string | null;
  action: AuditAction;
  status: AuditStatus;
  ip_address: string;
  user_agent: string | null;
  request_details: Record<string, unknown> | null;
  response_time_ms: number | null;
  error_message: string | null;
  timestamp: string;
}
export interface AuditLogListResponse {
  items: AuditLogResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AuditLogListParams {
  client_id?: string;
  action?: AuditAction;
  status?: AuditStatus;
  from_date?: string;
  to_date?: string;
  sort_by?: 'timestamp' | 'action';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}