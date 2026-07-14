export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface LeaveRequest {
  id: string;
  employee_id: string;
  employee_name: string;
  leave_type: 'annual' | 'sick' | 'casual' | 'sabbatical' | 'maternity' | 'paternity';
  start_date: string;
  end_date: string;
  duration_days: number;
  reason: string | null;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  attachment_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateLeaveRequest {
  leave_type: 'annual' | 'sick' | 'casual' | 'sabbatical' | 'maternity' | 'paternity';
  start_date: string;
  end_date: string;
  reason?: string;
  attachment_url?: string;
}

export interface UpdateLeaveRequest {
  start_date?: string;
  end_date?: string;
  reason?: string;
  attachment_url?: string;
}

export interface ApprovalTask {
  id: string;
  request_id: string;
  approver_id: string;
  approval_level: number;
  status: 'pending' | 'approved' | 'rejected';
  decision_at: string | null;
  comments: string | null;
  leave_request: LeaveRequest;
  created_at: string;
}

export interface LeaveBalance {
  employee_id: string;
  leave_type: 'annual' | 'sick' | 'casual' | 'sabbatical' | 'maternity' | 'paternity';
  balance_available: number;
  balance_used: number;
  balance_pending: number;
  last_synced: string;
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  department: string;
  manager_id: string | null;
}

export interface LeaveRequestListParams {
  employee_id?: string;
  status?: 'pending' | 'approved' | 'rejected' | 'cancelled';
  leave_type?: 'annual' | 'sick' | 'casual' | 'sabbatical' | 'maternity' | 'paternity';
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}

export interface LeaveRequestListResponse {
  items: LeaveRequest[];
  total: number;
  page: number;
  page_size: number;
}

export interface ApprovalTaskListParams {
  status?: 'pending' | 'approved' | 'rejected';
  page?: number;
  page_size?: number;
}

export interface ApprovalTaskListResponse {
  items: ApprovalTask[];
  total: number;
  page: number;
  page_size: number;
}

export interface EmployeeSearchParams {
  q?: string;
  department?: string;
  limit?: number;
}

export const LEAVE_TYPE_OPTIONS = ['annual', 'sick', 'casual', 'sabbatical', 'maternity', 'paternity'] as const;
export type LeaveType = typeof LEAVE_TYPE_OPTIONS[number];

export const STATUS_OPTIONS = ['pending', 'approved', 'rejected', 'cancelled'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const APPROVAL_STATUS_OPTIONS = ['pending', 'approved', 'rejected'] as const;
export type ApprovalStatus = typeof APPROVAL_STATUS_OPTIONS[number];