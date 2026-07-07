export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface LeaveRequestCreate {
  start_date: string;
  end_date: string;
  leave_type: LeaveType;
  reason: string;
}

export interface LeaveRequestUpdate {
  start_date?: string;
  end_date?: string;
  leave_type?: LeaveType;
  reason?: string;
}

export interface LeaveRequestResponse {
  id: string;
  request_number: string;
  employee_id: string;
  employee_name?: string;
  start_date: string;
  end_date: string;
  leave_type: LeaveType;
  reason: string;
  status: LeaveRequestStatus;
  business_days: number;
  manager_id: string | null;
  manager_name: string | null;
  manager_comments: string | null;
  approved_at: string | null;
  rejected_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeaveRequestListParams {
  status?: LeaveRequestStatus[];
  leave_type?: LeaveType[];
  employee_id?: string;
  start_date?: string;
  end_date?: string;
  sort_by?: 'created_at' | 'start_date' | 'request_number';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface LeaveRequestListResponse {
  items: LeaveRequestResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface EmployeeCreate {
  name: string;
  email: string;
  department: string;
  manager_id?: string | null;
  hire_date?: string;
}

export interface EmployeeUpdate {
  name?: string;
  email?: string;
  department?: string;
  manager_id?: string | null;
  hire_date?: string;
}

export interface EmployeeResponse {
  id: string;
  name: string;
  email: string;
  department: string;
  manager_id: string | null;
  manager_name: string | null;
  hire_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface EmployeeListParams {
  department?: string[];
  manager_id?: string;
  search?: string;
  sort_by?: 'name' | 'email' | 'department';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface EmployeeListResponse {
  items: EmployeeResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface LeaveBalanceResponse {
  leave_type: LeaveType;
  total_allocated: number;
  used: number;
  pending: number;
  available: number;
  year?: number;
}

export interface LeaveTypeResponse {
  code: string;
  name: string;
  max_days_per_year: number;
  carry_over_allowed?: boolean;
  max_carry_over_days: number | null;
}

export const LEAVE_REQUEST_STATUS_OPTIONS = ['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED'] as const;
export type LeaveRequestStatus = typeof LEAVE_REQUEST_STATUS_OPTIONS[number];

export const LEAVE_TYPE_OPTIONS = ['ANNUAL', 'SICK', 'MATERNITY', 'PATERNITY', 'PERSONAL'] as const;
export type LeaveType = typeof LEAVE_TYPE_OPTIONS[number];

export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];