export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface LeaveRequest {
  id: string;
  request_number: string;
  employee_id: string;
  employee_name?: string;
  employee_department?: string;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  reason: string;
  status: LeaveRequestStatus;
  days_requested: number;
  attachment_url: string | null;
  manager_approval_notes: string | null;
  hr_approval_notes: string | null;
  rejection_reason: string | null;
  approved_by_manager_id: string | null;
  approved_by_hr_id: string | null;
  manager_approved_at: string | null;
  hr_approved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateLeaveRequest {
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  reason: string;
  attachment_url?: string | null;
}

export interface UpdateLeaveRequest {
  start_date?: string;
  end_date?: string;
  reason?: string;
  attachment_url?: string | null;
}

export interface Employee {
  id: string;
  employee_number: string;
  first_name: string;
  last_name: string;
  email: string;
  department: string;
  manager_id: string | null;
  manager_name: string | null;
  status: EmployeeStatus;
  fte: number;
  hire_date: string;
  created_at: string;
  updated_at: string;
}

export interface LeaveBalance {
  employee_id: string;
  employee_name?: string;
  employee_department?: string;
  annual_opening: number;
  annual_accrued_ytd: number;
  annual_used_ytd: number;
  annual_provisional_hold: number;
  annual_available: number;
  sick_opening: number;
  sick_accrued_ytd: number;
  sick_used_ytd: number;
  sick_provisional_hold: number;
  sick_available: number;
  unpaid_used_ytd: number;
  unpaid_provisional_hold: number;
  last_updated: string;
  updated_by: string;
}

export interface UpdateLeaveBalance {
  annual_opening?: number;
  annual_accrued_ytd?: number;
  annual_used_ytd?: number;
  sick_opening?: number;
  sick_accrued_ytd?: number;
  sick_used_ytd?: number;
  unpaid_used_ytd?: number;
}

export interface LeaveRequestListParams {
  status?: LeaveRequestStatus;
  leave_type?: LeaveType;
  employee_id?: string;
  start_date_from?: string;
  start_date_to?: string;
  page?: number;
  page_size?: number;
  sort_by?: 'created_at' | 'start_date' | 'status';
  order?: 'asc' | 'desc';
}

export interface LeaveRequestListResponse {
  items: LeaveRequest[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface EmployeeListParams {
  department?: string;
  manager_id?: string;
  status?: EmployeeStatus;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface EmployeeListResponse {
  items: Employee[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface LeaveBalanceListParams {
  employee_id?: string;
  department?: string;
  page?: number;
  page_size?: number;
}

export interface LeaveBalanceListResponse {
  items: LeaveBalance[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export const LEAVE_REQUEST_STATUS_OPTIONS = ['SUBMITTED', 'PENDING_MANAGER_REVIEW', 'MANAGER_APPROVED', 'PENDING_HR_REVIEW', 'HR_APPROVED', 'REJECTED'] as const;
export type LeaveRequestStatus = typeof LEAVE_REQUEST_STATUS_OPTIONS[number];

export const LEAVE_TYPE_OPTIONS = ['ANNUAL', 'SICK', 'UNPAID'] as const;
export type LeaveType = typeof LEAVE_TYPE_OPTIONS[number];

export const EMPLOYEE_STATUS_OPTIONS = ['ACTIVE', 'INACTIVE'] as const;
export type EmployeeStatus = typeof EMPLOYEE_STATUS_OPTIONS[number];

export const SORT_BY_OPTIONS = ['created_at', 'start_date', 'status'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];