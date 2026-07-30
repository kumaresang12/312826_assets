export interface StudentCreate {
  full_name: string;
  email: string;
  phone_number: string;
}
export interface StudentUpdate {
  full_name?: string;
  email?: string;
  phone_number?: string;
}
export interface StudentResponse {
  id: string;
  student_id: string;
  full_name: string;
  email: string;
  phone_number: string;
  created_at: string;
  updated_at: string;
}
export interface StudentListResponse {
  items: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface StudentListParams {
  search?: string;
  sort_by?: 'full_name' | 'student_id' | 'email' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ImportResult {
  total_rows: number;
  successful: number;
  failed: number;
  errors: ImportError[];
}
export interface ImportError {
  row?: number;
  field?: string;
  message?: string;
}
export const ACTION_OPTIONS = ['CREATE', 'UPDATE', 'DELETE', 'IMPORT'] as const;
export type Action = typeof ACTION_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['STUDENT'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export interface AuditLogResponse {
  id: string;
  entity_type: EntityType;
  entity_id: string;
  action: Action;
  changes: Record<string, unknown>;
  performed_at: string;
}
export interface AuditLogListResponse {
  items: AuditLogResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AuditLogListParams {
  entity_id?: string;
  action?: Action;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}
export interface DashboardStats {
  total_students: number;
  registrations_today: number;
  registrations_this_week: number;
  registrations_this_month: number;
}
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}