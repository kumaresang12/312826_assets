export const EMPLOYEE_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type EmployeeStatus = typeof EMPLOYEE_STATUS_OPTIONS[number];
export const ROLE_OPTIONS = ['employee', 'manager', 'hr_admin', 'system_admin'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'late', 'early_checkout', 'absent'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export const TODAY_STATUS_OPTIONS = ['not_checked_in', 'checked_in', 'checked_out'] as const;
export type TodayStatus = typeof TODAY_STATUS_OPTIONS[number];
export const CORRECTION_TYPE_OPTIONS = ['check_in', 'check_out', 'both'] as const;
export type CorrectionType = typeof CORRECTION_TYPE_OPTIONS[number];
export const CORRECTION_STATUS_OPTIONS = ['pending', 'approved', 'rejected'] as const;
export type CorrectionStatus = typeof CORRECTION_STATUS_OPTIONS[number];
export const CORRECTION_UPDATE_STATUS_OPTIONS = ['approved', 'rejected'] as const;
export type CorrectionUpdateStatus = typeof CORRECTION_UPDATE_STATUS_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface LoginRequest {
  email: string;
  password: string;
}
export interface LoginResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  employee_id: string;
  role: Role;
}
export interface EmployeeCreateRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  department_id: string;
  role: Role;
  phone?: string | null;
  hire_date?: string | null;
}
export interface EmployeeUpdateRequest {
  first_name?: string;
  last_name?: string;
  department_id?: string;
  role?: Role;
  phone?: string | null;
  status?: EmployeeStatus;
}
export interface EmployeeResponse {
  id: string;
  employee_number: string;
  email: string;
  first_name: string;
  last_name: string;
  department_id: string;
  department_name: string;
  role: Role;
  phone: string | null;
  hire_date: string | null;
  status: EmployeeStatus;
  created_at: string;
  updated_at: string;
}
export interface EmployeeListResponse {
  items: EmployeeResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface EmployeeListParams {
  department_id?: string;
  status?: string;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface CheckInRequest {
  employee_id: string;
  notes?: string | null;
}
export interface CheckOutRequest {
  employee_id: string;
  notes?: string | null;
}
export interface AttendanceRecordResponse {
  id: string;
  employee_id: string;
  employee_name: string;
  date: string;
  check_in_time: string | null;
  check_out_time: string | null;
  duration_minutes: number | null;
  status: AttendanceStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface AttendanceRecordListResponse {
  items: AttendanceRecordResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AttendanceRecordListParams {
  employee_id?: string;
  date_from?: string;
  date_to?: string;
  status?: string;
  page?: number;
  page_size?: number;
}
export interface TodayAttendanceResponse {
  has_checked_in: boolean;
  has_checked_out: boolean;
  check_in_time: string | null;
  check_out_time: string | null;
  duration_minutes: number | null;
  status: TodayStatus | null;
}
export interface CorrectionRequestCreateRequest {
  employee_id: string;
  attendance_record_id: string;
  correction_type: CorrectionType;
  requested_check_in_time?: string | null;
  requested_check_out_time?: string | null;
  requested_time: string;
  reason: string;
}
export interface CorrectionRequestUpdateRequest {
  status: CorrectionUpdateStatus;
  reviewer_notes?: string | null;
}
export interface CorrectionRequestResponse {
  id: string;
  employee_id: string;
  employee_name: string;
  attendance_record_id: string;
  attendance_date: string;
  correction_type: CorrectionType;
  requested_check_in_time: string | null;
  requested_check_out_time: string | null;
  reason: string;
  status: CorrectionStatus;
  reviewed_by: string | null;
  reviewer_name: string | null;
  reviewer_notes: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface CorrectionRequestListResponse {
  items: CorrectionRequestResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface CorrectionRequestListParams {
  employee_id?: string;
  status?: string;
  page?: number;
  page_size?: number;
}
export interface DepartmentCreateRequest {
  name: string;
  description?: string | null;
  manager_id?: string | null;
}
export interface DepartmentUpdateRequest {
  name?: string;
  description?: string | null;
  manager_id?: string | null;
}
export interface DepartmentResponse {
  id: string;
  name: string;
  description: string | null;
  manager_id: string | null;
  manager_name: string | null;
  employee_count: number;
  created_at: string;
  updated_at: string;
}
export interface DepartmentListResponse {
  items: DepartmentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DepartmentListParams {
  search?: string;
  page?: number;
  page_size?: number;
}
export interface DashboardSummaryResponse {
  date: string;
  total_employees: number;
  checked_in_count: number;
  checked_out_count: number;
  late_count: number;
  absent_count: number;
  pending_corrections: number;
}
export interface DashboardSummaryParams {
  date?: string;
  department_id?: string;
}