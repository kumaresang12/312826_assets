export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface LeaveRequestCreate {
  leave_type_id: string;
  start_date: string;
  end_date: string;
  reason: string;
  comments?: string;
  half_day_type?: 'morning' | 'afternoon' | null;
}

export interface LeaveRequestUpdate {
  start_date?: string;
  end_date?: string;
  reason?: string;
  comments?: string;
  half_day_type?: 'morning' | 'afternoon' | null;
}

export const LEAVE_REQUEST_STATUS_OPTIONS = [
  'draft',
  'submitted', 
  'pending_approval',
  'approved',
  'rejected',
  'returned',
  'cancelled',
  'processed'
] as const;

export type LeaveRequestStatus = typeof LEAVE_REQUEST_STATUS_OPTIONS[number];

export const HALF_DAY_TYPE_OPTIONS = ['morning', 'afternoon'] as const;
export type HalfDayType = typeof HALF_DAY_TYPE_OPTIONS[number];

export interface LeaveRequestResponse {
  id: string;
  employee_id: string;
  employee_name?: string;
  leave_type_id: string;
  leave_type_name?: string;
  start_date: string;
  end_date: string;
  duration_days?: number;
  status: LeaveRequestStatus;
  reason: string;
  comments: string | null;
  half_day_type: HalfDayType | null;
  approver_comments: string | null;
  workday_absence_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeaveBalanceUpdate {
  manual_adjustment?: number;
  adjustment_reason?: string;
}

export const WORKDAY_SYNC_STATUS_OPTIONS = ['synced', 'pending', 'failed'] as const;
export type WorkdaySyncStatus = typeof WORKDAY_SYNC_STATUS_OPTIONS[number];

export interface LeaveBalanceResponse {
  id: string;
  employee_id: string;
  employee_name?: string;
  leave_type_id: string;
  leave_type_name?: string;
  accrued_balance: number;
  used_balance: number;
  pending_balance: number;
  available_balance: number;
  manual_adjustment?: number;
  workday_sync_status?: WorkdaySyncStatus;
  last_sync_at: string | null;
  created_at: string;
  updated_at: string;
}

export const ACCRUAL_METHOD_OPTIONS = ['monthly', 'annual', 'manual', 'formula'] as const;
export type AccrualMethod = typeof ACCRUAL_METHOD_OPTIONS[number];

export interface LeaveTypeCreate {
  name: string;
  code: string;
  description?: string;
  accrual_method: AccrualMethod;
  accrual_rate?: number;
  max_balance: number;
  carryover_limit?: number;
  region?: string;
  requires_approval?: boolean;
  is_active: boolean;
}

export interface LeaveTypeUpdate {
  name?: string;
  description?: string;
  accrual_method?: AccrualMethod;
  accrual_rate?: number;
  max_balance?: number;
  carryover_limit?: number;
  region?: string;
  requires_approval?: boolean;
  is_active?: boolean;
}

export interface LeaveTypeResponse {
  id: string;
  name: string;
  code: string;
  description: string | null;
  accrual_method: AccrualMethod;
  accrual_rate?: number;
  max_balance: number;
  carryover_limit?: number;
  region: string | null;
  requires_approval: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const APPROVAL_STATUS_OPTIONS = ['pending', 'overdue', 'all'] as const;
export type ApprovalStatus = typeof APPROVAL_STATUS_OPTIONS[number];

export interface ApprovalItemResponse {
  id: string;
  leave_request_id: string;
  employee_name: string;
  leave_type_name: string;
  start_date: string;
  end_date: string;
  duration_days: number;
  reason: string;
  submitted_at: string;
  sla_due_at: string;
  is_overdue: boolean;
}

export interface LeaveRequestListParams {
  status?: string;
  leave_type?: string;
  employee_id?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface LeaveRequestListResponse {
  items: LeaveRequestResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface LeaveBalanceListParams {
  employee_id?: string;
  leave_type?: string;
  page?: number;
  page_size?: number;
}

export interface LeaveBalanceListResponse {
  items: LeaveBalanceResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface LeaveTypeListParams {
  active_only?: boolean;
  region?: string;
}

export interface ApprovalQueueParams {
  status?: string;
  page?: number;
  page_size?: number;
}

export interface ApprovalQueueResponse {
  items: ApprovalItemResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface HealthResponse {
  status: string;
}

export interface ApproveRequestPayload {
  comments?: string;
}

export interface RejectRequestPayload {
  reason: string;
  comments?: string;
}