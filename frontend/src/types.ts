export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}
export interface LoginRequest {
  email: string;
  password: string;
}
export interface LoginResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  employee: Employee;
}
export interface Employee {
  id: string;
  employee_number: string;
  email: string;
  first_name: string;
  last_name: string;
  department_id: string;
  department_name: string;
  role: EmployeeRole;
  status: EmployeeStatus;
  hire_date: string;
  created_at: string;
  updated_at: string;
}
export const EMPLOYEE_ROLE_OPTIONS = ['employee', 'manager', 'hr_admin', 'system_admin'] as const;
export type EmployeeRole = typeof EMPLOYEE_ROLE_OPTIONS[number];
export const EMPLOYEE_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type EmployeeStatus = typeof EMPLOYEE_STATUS_OPTIONS[number];
export interface EmployeeCreateRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  department_id: string;
  role: EmployeeRole;
  hire_date?: string;
}
export interface EmployeeUpdateRequest {
  first_name?: string;
  last_name?: string;
  department_id?: string;
  role?: EmployeeRole;
  status?: EmployeeStatus;
  hire_date?: string;
}
export interface EmployeeListResponse {
  items: Employee[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface EmployeeListParams {
  department_id?: string;
  role?: EmployeeRole;
  status?: EmployeeStatus;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface Department {
  id: string;
  name: string;
  code: string;
  manager_id: string | null;
  manager_name: string | null;
  employee_count: number;
  created_at: string;
  updated_at: string;
}
export interface DepartmentCreateRequest {
  name: string;
  code: string;
  manager_id?: string | null;
}
export interface DepartmentUpdateRequest {
  name?: string;
  code?: string;
  manager_id?: string | null;
}
export interface DepartmentListResponse {
  items: Department[];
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
export interface AttendanceRecord {
  id: string;
  employee_id: string;
  employee_name: string;
  employee_number: string;
  department_name: string;
  date: string;
  check_in_time: string | null;
  check_out_time: string | null;
  total_hours: number | null;
  status: AttendanceStatus;
  is_late: boolean;
  is_early_checkout: boolean;
  device_info: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'half_day', 'on_leave'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export interface AttendanceRecordListResponse {
  items: AttendanceRecord[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AttendanceRecordListParams {
  employee_id?: string;
  department_id?: string;
  date_from?: string;
  date_to?: string;
  status?: AttendanceStatus;
  page?: number;
  page_size?: number;
}
export interface CheckInRequest {
  employee_id: string;
  latitude?: number | null;
  longitude?: number | null;
  device_info?: Record<string, unknown> | null;
}
export interface CheckOutRequest {
  employee_id: string;
  latitude?: number | null;
  longitude?: number | null;
  device_info?: Record<string, unknown> | null;
}
export interface TodayStatusResponse {
  has_checked_in: boolean;
  has_checked_out: boolean;
  check_in_time: string | null;
  check_out_time: string | null;
  total_hours: number | null;
  status: TodayStatus | null;
}
export const TODAY_STATUS_OPTIONS = ['not_checked_in', 'checked_in', 'checked_out'] as const;
export type TodayStatus = typeof TODAY_STATUS_OPTIONS[number];
export interface Correction {
  id: string;
  employee_id: string;
  employee_name: string;
  attendance_record_id: string | null;
  correction_date: string;
  correction_type: CorrectionType;
  requested_check_in: string | null;
  requested_check_out: string | null;
  reason: string;
  status: CorrectionStatus;
  reviewed_by_id: string | null;
  reviewed_by_name: string | null;
  review_notes: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}
export const CORRECTION_TYPE_OPTIONS = ['missed_check_in', 'missed_check_out', 'time_adjustment', 'manual_entry'] as const;
export type CorrectionType = typeof CORRECTION_TYPE_OPTIONS[number];
export const CORRECTION_STATUS_OPTIONS = ['pending', 'approved', 'rejected'] as const;
export type CorrectionStatus = typeof CORRECTION_STATUS_OPTIONS[number];
export interface CorrectionCreateRequest {
  employee_id: string;
  attendance_record_id?: string | null;
  correction_date: string;
  correction_type: CorrectionType;
  requested_check_in?: string | null;
  requested_check_out?: string | null;
  reason: string;
}
export interface CorrectionReviewRequest {
  review_notes?: string | null;
}
export interface CorrectionListResponse {
  items: Correction[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface CorrectionListParams {
  employee_id?: string;
  status?: CorrectionStatus;
  page?: number;
  page_size?: number;
}
export interface TeamAttendanceResponse {
  items: AttendanceRecord[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
  summary: {
    total_employees: number;
    present_count: number;
    absent_count: number;
    late_count: number;
  };
}
export interface TeamAttendanceParams {
  date?: string;
  department_id?: string;
  page?: number;
  page_size?: number;
}
export interface TeamSummaryResponse {
  total_employees: number;
  total_working_days: number;
  average_attendance_rate: number;
  total_late_arrivals: number;
  total_early_checkouts: number;
  pending_corrections: number;
}
export interface TeamSummaryParams {
  date_from?: string;
  date_to?: string;
  department_id?: string;
}
export interface MyRecordsParams {
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}