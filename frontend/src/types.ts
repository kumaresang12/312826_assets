export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface EmployeeResponse {
  id: string;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  department: string;
  position: string;
  manager_id: string | null;
  manager_name: string | null;
  hire_date: string;
  status: 'active' | 'inactive' | 'probation';
  created_at: string;
  updated_at: string;
}

export const EMPLOYEE_STATUS_OPTIONS = ['active', 'inactive', 'probation'] as const;
export type EmployeeStatus = typeof EMPLOYEE_STATUS_OPTIONS[number];

export interface LeaveRequestCreate {
  leave_type: string;
  start_date: string;
  end_date: string;
  reason: string;
  half_day?: boolean;
}

export interface LeaveRequestUpdate {
  leave_type?: string;
  start_date?: string;
  end_date?: string;
  reason?: string;
  half_day?: boolean;
}

export interface LeaveRequestResponse {
  id: string;
  employee_id: string;
  employee_name: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  total_days: number;
  reason: string;
  status: 'DRAFT' | 'SUBMITTED' | 'MANAGER_REVIEW' | 'APPROVED' | 'DENIED' | 'ESCALATED';
  half_day: boolean;
  approver_id: string | null;
  approver_name: string | null;
  approval_comments: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

export const LEAVE_REQUEST_STATUS_OPTIONS = ['DRAFT', 'SUBMITTED', 'MANAGER_REVIEW', 'APPROVED', 'DENIED', 'ESCALATED'] as const;
export type LeaveRequestStatus = typeof LEAVE_REQUEST_STATUS_OPTIONS[number];

export interface LeaveBalanceUpdate {
  annual_allocation?: number;
  carryover_days?: number;
  adjustment_reason?: string;
}

export interface LeaveBalanceResponse {
  id: string;
  employee_id: string;
  employee_name: string;
  leave_type: string;
  annual_allocation: number;
  used_days: number;
  pending_days: number;
  available_days: number;
  carryover_days: number;
  fiscal_year: number;
  created_at: string;
  updated_at: string;
}

export interface LeaveTypeResponse {
  id: string;
  name: string;
  code: string;
  is_paid: boolean;
  requires_documentation: boolean;
  notice_period_days: number;
  max_consecutive_days: number | null;
  created_at: string;
  updated_at: string;
}

export interface NotificationResponse {
  id: string;
  employee_id: string;
  type: 'leave_request_submitted' | 'leave_request_approved' | 'leave_request_denied' | 'leave_balance_low' | 'manager_approval_required';
  title: string;
  message: string;
  is_read: boolean;
  related_request_id: string | null;
  created_at: string;
  updated_at: string;
}

export const NOTIFICATION_TYPE_OPTIONS = ['leave_request_submitted', 'leave_request_approved', 'leave_request_denied', 'leave_balance_low', 'manager_approval_required'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];

export const DASHBOARD_PERIOD_OPTIONS = ['current_month', 'current_quarter', 'current_year'] as const;
export type DashboardPeriod = typeof DASHBOARD_PERIOD_OPTIONS[number];

export interface EmployeeListParams {
  search?: string;
  department?: string;
  page?: number;
  page_size?: number;
}

export interface EmployeeListResponse {
  employees: EmployeeResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface LeaveRequestListParams {
  status?: string;
  leave_type?: string;
  employee_id?: string;
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}

export interface LeaveRequestListResponse {
  requests: LeaveRequestResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface LeaveBalanceListParams {
  employee_id?: string;
  leave_type?: string;
}

export interface LeaveBalanceListResponse {
  balances: LeaveBalanceResponse[];
}

export interface LeaveTypeListResponse {
  leave_types: LeaveTypeResponse[];
}

export interface NotificationListParams {
  employee_id?: string;
  read?: boolean;
  page?: number;
  page_size?: number;
}

export interface NotificationListResponse {
  notifications: NotificationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DashboardStatsResponse {
  pending_requests: number;
  approved_requests: number;
  total_leave_days_used: number;
  total_leave_days_remaining: number;
  team_on_leave_today: number;
}

export interface HealthCheckResponse {
  status: string;
}

export interface ApprovalRequest {
  comments: string;
}