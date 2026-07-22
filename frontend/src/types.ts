// User types
export type UserRole = 'employee' | 'manager' | 'hr_admin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  department: string;
  manager_id: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  role: UserRole;
}

export interface LoginResponse {
  user: User;
  token: string;
}

// Leave Type types
export type GenderApplicability = 'all' | 'male' | 'female';

export interface LeaveType {
  id: string;
  name: string;
  description: string | null;
  default_entitlement: number;
  is_active: boolean;
  is_paid: boolean;
  requires_attachment: boolean;
  max_consecutive_days: number | null;
  min_notice_days: number;
  gender_applicability: GenderApplicability;
  carry_forward_max: number;
  carry_forward_expiry_months: number;
  created_at: string;
}

export interface LeaveTypeCreate {
  name: string;
  description?: string;
  default_entitlement: number;
  is_active?: boolean;
  is_paid?: boolean;
  requires_attachment?: boolean;
  max_consecutive_days?: number;
  min_notice_days?: number;
  gender_applicability?: GenderApplicability;
  carry_forward_max?: number;
  carry_forward_expiry_months?: number;
}

export interface LeaveTypeUpdate {
  name?: string;
  description?: string;
  default_entitlement?: number;
  is_active?: boolean;
  is_paid?: boolean;
  requires_attachment?: boolean;
  max_consecutive_days?: number;
  min_notice_days?: number;
  gender_applicability?: GenderApplicability;
  carry_forward_max?: number;
  carry_forward_expiry_months?: number;
}

// Leave Balance types
export interface LeaveBalance {
  id: string;
  user_id: string;
  leave_type_id: string;
  leave_type_name: string;
  year: number;
  total_entitlement: number;
  used: number;
  remaining: number;
  carried_forward: number;
}

// Leave Request types
export type LeaveStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';
export type HalfDayPeriod = 'morning' | 'afternoon';

export interface LeaveRequest {
  id: string;
  user_id: string;
  user_name: string;
  user_department: string;
  leave_type_id: string;
  leave_type_name: string;
  start_date: string;
  end_date: string;
  is_half_day: boolean;
  half_day_period: HalfDayPeriod | null;
  reason: string;
  status: LeaveStatus;
  days: number;
  approver_id: string | null;
  approver_comment: string | null;
  attachment_urls: string[];
  created_at: string;
  updated_at: string;
}

export interface LeaveRequestCreate {
  leave_type_id: string;
  start_date: string;
  end_date: string;
  is_half_day?: boolean;
  half_day_period?: HalfDayPeriod;
  reason: string;
}

export interface LeaveRequestUpdate {
  status?: LeaveStatus;
  approver_comment?: string;
}

// Holiday types
export interface Holiday {
  id: string;
  name: string;
  date: string;
  description: string | null;
  is_recurring: boolean;
  created_at: string;
}

export interface HolidayCreate {
  name: string;
  date: string;
  description?: string;
  is_recurring?: boolean;
}

export interface HolidayUpdate {
  name?: string;
  date?: string;
  description?: string;
  is_recurring?: boolean;
}

// Dashboard types
export interface DashboardStats {
  total_leaves_this_month: number;
  pending_approvals: number;
  on_leave_today: number;
  upcoming_leaves: number;
}

export interface EmployeeOnLeave {
  id: string;
  name: string;
  avatar_url: string | null;
  leave_type: string;
  department: string;
}

// Notification types
export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

// Health check
export interface HealthResponse {
  status: string;
  timestamp: string;
}

// Auth context type
export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}
