export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export const STATUS_OPTIONS = ['present', 'absent', 'late', 'half_day', 'sick_leave'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const APPROVAL_STATUS_OPTIONS = ['pending', 'approved', 'rejected'] as const;
export type ApprovalStatus = typeof APPROVAL_STATUS_OPTIONS[number];

export const ROLE_OPTIONS = ['teacher', 'department_head', 'hr_manager', 'administrator', 'principal'] as const;
export type Role = typeof ROLE_OPTIONS[number];

export const USER_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];

export interface AttendanceRecord {
  id: string;
  user_id: string;
  user_name?: string;
  department_name?: string;
  date: string;
  status: Status;
  check_in_time: string | null;
  check_out_time: string | null;
  notes: string | null;
  approval_status: ApprovalStatus;
  approved_by: string | null;
  approved_by_name: string | null;
  approved_at: string | null;
  approval_comments: string | null;
  created_at: string;
  updated_at: string;
}

export interface AttendanceRecordCreate {
  user_id: string;
  date: string;
  status: Status;
  check_in_time?: string;
  check_out_time?: string;
  notes?: string;
}

export interface AttendanceRecordUpdate {
  status?: Status;
  check_in_time?: string;
  check_out_time?: string;
  notes?: string;
}

export interface AttendanceRecordListParams {
  user_id?: string;
  status?: Status;
  date_from?: string;
  date_to?: string;
  approval_status?: ApprovalStatus;
  department_id?: string;
  page?: number;
  page_size?: number;
}

export interface AttendanceRecordListResponse {
  data: AttendanceRecord[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  head_id: string | null;
  head_name: string | null;
  teacher_count?: number;
  created_at: string;
  updated_at: string;
}

export interface DepartmentCreate {
  name: string;
  code: string;
  head_id?: string;
}

export interface DepartmentUpdate {
  name?: string;
  code?: string;
  head_id?: string;
}

export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name?: string;
  employee_id: string | null;
  phone: string | null;
  role: Role;
  department_id: string | null;
  department_name: string | null;
  status: UserStatus;
  hire_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserCreate {
  email: string;
  first_name: string;
  last_name: string;
  employee_id?: string;
  phone?: string;
  role: Role;
  department_id?: string;
  status?: UserStatus;
  hire_date?: string;
}

export interface UserUpdate {
  first_name?: string;
  last_name?: string;
  employee_id?: string;
  phone?: string;
  role?: Role;
  department_id?: string;
  status?: UserStatus;
  hire_date?: string;
}

export interface UserListParams {
  role?: Role;
  department_id?: string;
  status?: UserStatus;
  page?: number;
  page_size?: number;
}

export interface UserListResponse {
  data: User[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AttendanceSummary {
  total_days: number;
  present_days: number;
  absent_days: number;
  late_days: number;
  half_days: number;
  sick_leave_days: number;
  attendance_rate: number;
  by_department: Array<{
    department_name: string;
    total_teachers: number;
    attendance_rate: number;
  }>;
}

export interface AttendanceSummaryParams {
  date_from: string;
  date_to: string;
  department_id?: string;
  user_id?: string;
}

export interface BulkApproveRequest {
  record_ids: string[];
  comments?: string;
}

export interface BulkApproveResponse {
  approved_count: number;
  failed_records: Array<{
    record_id: string;
    error: string;
  }>;
}