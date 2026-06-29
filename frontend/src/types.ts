export const STATUS_OPTIONS = ['pending', 'verified', 'rejected'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const ACTION_OPTIONS = ['created', 'updated', 'deleted', 'verified', 'rejected'] as const;
export type Action = typeof ACTION_OPTIONS[number];
export const SORT_BY_OPTIONS = ['name', 'email', 'created_at', 'date_of_birth'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export interface RegistrationResponse {
  id: string;
  name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  consent_given: boolean;
  status: Status;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}
export interface RegistrationCreate {
  name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  consent_given: boolean;
}
export interface RegistrationUpdate {
  name?: string;
  email?: string;
  phone?: string;
  date_of_birth?: string;
}
export interface RegistrationListParams {
  search?: string;
  status?: Status;
  consent_given?: boolean;
  sort_by?: SortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface RegistrationListResponse {
  items: RegistrationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AuditLogResponse {
  id: string;
  registration_id: string | null;
  action: Action;
  changes: Record<string, unknown> | null;
  ip_address: string;
  user_agent: string;
  created_at: string;
}
export interface AuditLogListParams {
  registration_id?: string;
  action?: Action;
  from_date?: string;
  to_date?: string;
  page?: number;
  page_size?: number;
}
export interface AuditLogListResponse {
  items: AuditLogResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_registrations: number;
  pending_count: number;
  verified_count: number;
  rejected_count: number;
  registrations_today: number;
  registrations_this_week: number;
}
export interface EmailAvailability {
  available: boolean;
  email: string;
}
export interface PhoneAvailability {
  available: boolean;
  phone: string;
}
export interface HealthCheck {
  status: string;
  timestamp: string;
}
export interface RejectReason {
  reason: string;
}