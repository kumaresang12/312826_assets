export const STATUS_OPTIONS = ['pending', 'approved', 'rejected'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const SORT_BY_OPTIONS = ['name', 'email', 'created_at', 'status'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['student'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export const ACTION_OPTIONS = ['created', 'updated', 'deleted', 'status_changed'] as const;
export type Action = typeof ACTION_OPTIONS[number];
export interface HealthResponse {
  status: string;
  timestamp: string;
}
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface StudentRegistrationRequest {
  name: string;
  email: string;
  phone: string;
  date_of_birth: string;
}
export interface StudentUpdateRequest {
  name?: string;
  email?: string;
  phone?: string;
  date_of_birth?: string;
  notes?: string;
}
export interface StudentStatusUpdateRequest {
  status: Status;
  status_reason?: string;
}
export interface StudentResponse {
  id: string;
  student_number: string;
  name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  age: number;
  status: Status;
  status_reason: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface StudentListParams {
  search?: string;
  status?: Status;
  date_from?: string;
  date_to?: string;
  sort_by?: SortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface StudentListResponse {
  items: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStatsResponse {
  total_students: number;
  pending_count: number;
  approved_count: number;
  rejected_count: number;
  registrations_today: number;
  registrations_this_week: number;
  registrations_this_month: number;
}
export interface ActivityLogResponse {
  id: string;
  entity_type: EntityType;
  entity_id: string;
  entity_name: string;
  action: Action;
  changes: Record<string, unknown> | null;
  created_at: string;
}
export interface ActivityLogListParams {
  entity_type?: EntityType;
  action?: Action;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}
export interface ActivityLogListResponse {
  items: ActivityLogResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface StudentExportParams {
  status?: Status;
  date_from?: string;
  date_to?: string;
}