export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface EmployeeRequest {
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  department: string;
  role: 'employee' | 'manager' | 'hr_admin' | 'system_admin';
  manager_id?: string;
  hire_date?: string;
}

export interface EmployeeResponse {
  id: string;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  department: string;
  role: 'employee' | 'manager' | 'hr_admin' | 'system_admin';
  manager_id?: string;
  manager_name?: string;
  hire_date?: string;
  created_at: string;
  updated_at: string;
}

export interface LeaveRequestRequest {
  employee_id: string;
  leave_type: 'annual' | 'sick' | 'maternity' | 'paternity' | 'compassionate';
  start_date: string;
  end_date: string;
  reason: string;
  comments?: string;
  half_day?: boolean;
  return_to_work_plan?: string;
}

export interface LeaveRequestResponse {
  id: string;
  employee_id: string;
  employee_name: string;
  leave_type: 'annual' | 'sick' | 'maternity' | 'paternity' | 'compassionate';
  start_date: string;
  end_date: string;
  days_requested: number;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  reason: string;
  comments?: string;
  half_day?: boolean;
  return_to_work_plan?: string;
  approved_by?: string;
  approved_at?: string;
  rejection_reason?: string;
  created_at: string;
  updated_at: string;
}

export interface LeaveBalanceResponse {
  leave_type: 'annual' | 'sick' | 'maternity' | 'paternity' | 'compassionate';
  total_days: number;
  used_days: number;
  remaining_days: number;
  accrued_this_year: number;
  carried_over?: number;
}

export interface CalendarEventResponse {
  employee_id: string;
  employee_name: string;
  department?: string;
  leave_type: 'annual' | 'sick' | 'maternity' | 'paternity' | 'compassionate';
  start_date: string;
  end_date: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  half_day?: boolean;
}

export interface ApprovalResponse {
  id: string;
  leave_request_id: string;
  employee_name: string;
  department?: string;
  leave_type: 'annual' | 'sick' | 'maternity' | 'paternity' | 'compassionate';
  start_date: string;
  end_date: string;
  days_requested: number;
  approval_level: 'manager' | 'hr';
  due_at: string;
  is_overdue: boolean;
  reason?: string;
  submitted_at?: string;
}

export interface BlackoutDateRequest {
  start_date: string;
  end_date: string;
  reason: string;
  department?: string;
  applies_to_all?: boolean;
}

export interface BlackoutDateResponse {
  id: string;
  start_date: string;
  end_date: string;
  reason: string;
  department?: string;
  applies_to_all?: boolean;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface EmployeeListParams {
  search?: string;
  department?: string;
  manager_id?: string;
  page?: number;
  page_size?: number;
}

export interface EmployeeListResponse {
  data: EmployeeResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface LeaveRequestListParams {
  employee_id?: string;
  status?: 'pending' | 'approved' | 'rejected' | 'cancelled';
  leave_type?: 'annual' | 'sick' | 'maternity' | 'paternity' | 'compassionate';
  start_date_from?: string;
  start_date_to?: string;
  page?: number;
  page_size?: number;
}

export interface LeaveRequestListResponse {
  data: LeaveRequestResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ApprovalListParams {
  approver_id?: string;
  approval_level?: 'manager' | 'hr';
  overdue_only?: boolean;
  page?: number;
  page_size?: number;
}

export interface ApprovalListResponse {
  data: ApprovalResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CalendarParams {
  start_date: string;
  end_date: string;
  team_id?: string;
  department?: string;
}

export interface BlackoutDateListParams {
  year?: number;
  department?: string;
}

export interface ApprovalRequest {
  approver_id: string;
  comments?: string;
}

export interface RejectionRequest {
  approver_id: string;
  reason: string;
}

export const ROLE_OPTIONS = ['employee', 'manager', 'hr_admin', 'system_admin'] as const;
export type Role = typeof ROLE_OPTIONS[number];

export const LEAVE_TYPE_OPTIONS = ['annual', 'sick', 'maternity', 'paternity', 'compassionate'] as const;
export type LeaveType = typeof LEAVE_TYPE_OPTIONS[number];

export const STATUS_OPTIONS = ['pending', 'approved', 'rejected', 'cancelled'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const APPROVAL_LEVEL_OPTIONS = ['manager', 'hr'] as const;
export type ApprovalLevel = typeof APPROVAL_LEVEL_OPTIONS[number];