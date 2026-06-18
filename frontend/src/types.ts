export const ROLE_OPTIONS = ['employee', 'manager', 'admin'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const EMPLOYEE_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type EmployeeStatus = typeof EMPLOYEE_STATUS_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['checked_in', 'checked_out', 'absent'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export const LEAVE_TYPE_OPTIONS = ['annual', 'sick', 'personal', 'unpaid'] as const;
export type LeaveType = typeof LEAVE_TYPE_OPTIONS[number];
export const LEAVE_STATUS_OPTIONS = ['pending', 'approved', 'rejected', 'changes_requested'] as const;
export type LeaveStatus = typeof LEAVE_STATUS_OPTIONS[number];

export interface EmployeeResponse {
  id: string;
  email: string;
  full_name: string;
  department: string;
  role: Role;
  manager_id: string | null;
  manager_name: string | null;
  phone: string | null;
  hire_date: string;
  status: EmployeeStatus;
  created_at: string;
  updated_at: string;
}

export interface EmployeeCreate {
  email: string;
  full_name: string;
  department: string;
  role: Role;
  manager_id?: string | null;
  phone?: string | null;
  hire_date: string;
}

export interface EmployeeUpdate {
  full_name?: string;
  department?: string;
  role?: Role;
  manager_id?: string | null;
  phone?: string | null;
  status?: EmployeeStatus;
}

export interface EmployeeListParams {
  search?: string;
  department?: string;
  role?: Role;
  status?: EmployeeStatus;
  sort_by?: 'full_name' | 'email' | 'department' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface EmployeeListResponse {
  items: EmployeeResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AttendanceResponse {
  id: string;
  employee_id: string;
  employee_name: string;
  date: string;
  check_in_time: string | null;
  check_out_time: string | null;
  hours_worked: number | null;
  status: AttendanceStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface AttendanceListParams {
  employee_id?: string;
  date_from?: string;
  date_to?: string;
  status?: AttendanceStatus;
  sort_by?: 'check_in_time' | 'check_out_time' | 'date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface AttendanceListResponse {
  items: AttendanceResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AttendanceSummary {
  date: string;
  total_employees: number;
  checked_in: number;
  checked_out: number;
  absent: number;
  on_leave: number;
  average_hours_worked: number | null;
}

export interface CheckInRequest {
  employee_id: string;
  notes?: string | null;
}

export interface CheckOutRequest {
  notes?: string | null;
}

export interface LeaveRequestResponse {
  id: string;
  employee_id: string;
  employee_name: string;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  total_days: number;
  reason: string;
  status: LeaveStatus;
  reviewer_id: string | null;
  reviewer_name: string | null;
  reviewer_comment: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeaveRequestCreate {
  employee_id: string;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  reason: string;
}

export interface LeaveRequestUpdate {
  leave_type?: LeaveType;
  start_date?: string;
  end_date?: string;
  reason?: string;
}

export interface LeaveRequestListParams {
  employee_id?: string;
  status?: LeaveStatus;
  leave_type?: LeaveType;
  date_from?: string;
  date_to?: string;
  sort_by?: 'start_date' | 'end_date' | 'created_at' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface LeaveRequestListResponse {
  items: LeaveRequestResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface LeaveDecisionRequest {
  reviewer_id: string;
  comment?: string | null;
}

export interface LeaveBalanceResponse {
  id: string;
  employee_id: string;
  employee_name: string;
  year: number;
  annual_total: number;
  annual_used: number;
  annual_remaining: number;
  sick_total: number;
  sick_used: number;
  sick_remaining: number;
  personal_total: number;
  personal_used: number;
  personal_remaining: number;
  created_at: string;
  updated_at: string;
}

export interface LeaveBalanceUpdate {
  year?: number;
  annual_total?: number;
  sick_total?: number;
  personal_total?: number;
}

export interface LeaveBalanceListParams {
  employee_id?: string;
  year?: number;
  page?: number;
  page_size?: number;
}

export interface LeaveBalanceListResponse {
  items: LeaveBalanceResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}