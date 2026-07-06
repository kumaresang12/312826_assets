export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface LeaveRequestCreate {
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  reason: string;
  emergency_contact?: string;
  document_urls?: string[];
}

export interface LeaveRequestUpdate {
  start_date?: string;
  end_date?: string;
  reason?: string;
  emergency_contact?: string;
  document_urls?: string[];
}

export interface LeaveRequestResponse {
  id: string;
  employee_id: string;
  employee_name: string;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  days_count: number;
  reason: string;
  emergency_contact: string | null;
  status: LeaveRequestStatus;
  manager_comments: string | null;
  hr_comments: string | null;
  document_urls: string[];
  created_at: string;
  updated_at: string;
}

export interface LeaveRequestListResponse {
  items: LeaveRequestResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface LeaveRequestListParams {
  status?: LeaveRequestStatus;
  leave_type?: LeaveType;
  employee_id?: string;
  start_date_from?: string;
  start_date_to?: string;
  page?: number;
  page_size?: number;
}

export interface LeaveBalanceResponse {
  id: string;
  employee_id: string;
  leave_type: LeaveType;
  total_entitlement: number;
  used_days: number;
  remaining_days: number;
  carryover_days: number;
  year: number;
}

export interface LeaveBalanceListParams {
  employee_id?: string;
  leave_type?: LeaveType;
}

export interface EmployeeCreate {
  first_name: string;
  last_name: string;
  email: string;
  employee_number: string;
  department: string;
  job_title: string;
  manager_id?: string | null;
  start_date: string;
  phone?: string;
  role?: EmployeeRole;
}

export interface EmployeeUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  department?: string;
  job_title?: string;
  manager_id?: string | null;
  phone?: string;
  role?: EmployeeRole;
  is_active?: boolean;
}

export interface EmployeeResponse {
  id: string;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  employee_number: string;
  department: string;
  job_title: string;
  manager_id: string | null;
  manager_name: string | null;
  start_date: string;
  phone: string | null;
  role: EmployeeRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface EmployeeListResponse {
  items: EmployeeResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface EmployeeListParams {
  department?: string;
  role?: EmployeeRole;
  search?: string;
  page?: number;
  page_size?: number;
}

export const LEAVE_TYPE_OPTIONS = ['annual', 'sick', 'maternity', 'paternity', 'compassionate'] as const;
export type LeaveType = typeof LEAVE_TYPE_OPTIONS[number];

export const LEAVE_REQUEST_STATUS_OPTIONS = ['pending', 'manager_approved', 'hr_approved', 'approved', 'rejected', 'cancelled'] as const;
export type LeaveRequestStatus = typeof LEAVE_REQUEST_STATUS_OPTIONS[number];

export const EMPLOYEE_ROLE_OPTIONS = ['employee', 'manager', 'hr_admin', 'system_admin'] as const;
export type EmployeeRole = typeof EMPLOYEE_ROLE_OPTIONS[number];

export interface ApproveRequest {
  comments?: string;
}

export interface RejectRequest {
  comments: string;
}

export interface HealthResponse {
  status: string;
}