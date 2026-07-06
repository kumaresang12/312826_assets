export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface AuthResponse {
  token: string;
  user: UserResponse;
}

export interface CreateClassRequest {
  name: string;
  code: string;
  description?: string;
  teacher_id: string;
  start_date?: string;
  end_date?: string;
}

export interface UpdateClassRequest {
  name?: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  status?: ClassStatus;
}

export interface ClassResponse {
  id: string;
  name: string;
  code: string;
  description?: string;
  teacher_id: string;
  teacher_name?: string;
  start_date?: string;
  end_date?: string;
  status: ClassStatus;
  student_count?: number;
  created_at: string;
  updated_at: string;
}

export interface ClassListResponse {
  items: ClassResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CreateSessionRequest {
  class_id: string;
  title: string;
  description?: string;
  scheduled_date: string;
  start_time: string;
  end_time: string;
}

export interface UpdateSessionRequest {
  title?: string;
  description?: string;
  scheduled_date?: string;
  start_time?: string;
  end_time?: string;
  status?: SessionStatus;
}

export interface SessionResponse {
  id: string;
  class_id: string;
  class_name?: string;
  title: string;
  description?: string;
  scheduled_date: string;
  start_time: string;
  end_time: string;
  status: SessionStatus;
  attendance_count?: number;
  total_students?: number;
  qr_code_active?: boolean;
  created_at: string;
  updated_at: string;
}

export interface SessionListResponse {
  items: SessionResponse[];
  total: number;
}

export interface QRCodeResponse {
  qr_code: string;
  token: string;
  expires_at: string;
  session_id?: string;
}

export interface MarkAttendanceRequest {
  session_id: string;
  student_id: string;
  status: AttendanceStatus;
  notes?: string;
}

export interface BulkAttendanceRequest {
  session_id: string;
  attendance_records: {
    student_id: string;
    status: AttendanceStatus;
    notes?: string;
  }[];
}

export interface QRScanRequest {
  token: string;
  student_id: string;
}

export interface AttendanceResponse {
  id: string;
  session_id: string;
  student_id: string;
  student_name?: string;
  status: AttendanceStatus;
  method?: AttendanceMethod;
  marked_by?: string;
  marked_at: string;
  notes?: string;
  created_at: string;
}

export interface AttendanceListResponse {
  items: AttendanceResponse[];
  total: number;
}

export interface BulkAttendanceResponse {
  success_count: number;
  failed_count: number;
  results: {
    student_id?: string;
    success?: boolean;
    error?: string;
    attendance?: AttendanceResponse;
  }[];
}

export interface CreateAppealRequest {
  session_id: string;
  student_id: string;
  reason: string;
  evidence_url?: string;
}

export interface UpdateAppealRequest {
  status: ApprovalStatus;
  reviewer_notes?: string;
}

export interface AppealResponse {
  id: string;
  session_id: string;
  student_id: string;
  student_name?: string;
  session_title?: string;
  class_name?: string;
  reason: string;
  evidence_url?: string;
  status: AppealStatus;
  reviewed_by?: string;
  reviewer_name?: string;
  reviewer_notes?: string;
  reviewed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface AppealListResponse {
  items: AppealResponse[];
  total: number;
  page: number;
}

export interface AttendanceReportResponse {
  summary: {
    total_sessions?: number;
    total_students?: number;
    attendance_rate?: number;
    present_count?: number;
    absent_count?: number;
    late_count?: number;
  };
  details: {
    student_id?: string;
    student_name?: string;
    total_sessions?: number;
    attended?: number;
    absent?: number;
    late?: number;
    attendance_rate?: number;
  }[];
}

export interface CreateUserRequest {
  email: string;
  password?: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  student_id?: string;
  phone?: string;
}

export interface UpdateUserRequest {
  first_name?: string;
  last_name?: string;
  phone?: string;
  status?: UserStatus;
}

export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name?: string;
  role: UserRole;
  student_id?: string;
  phone?: string;
  status: UserStatus;
  last_login?: string;
  created_at: string;
  updated_at: string;
}

export interface UserListResponse {
  items: UserResponse[];
  total: number;
  page: number;
}

export const CLASS_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type ClassStatus = typeof CLASS_STATUS_OPTIONS[number];

export const SESSION_STATUS_OPTIONS = ['active', 'completed', 'cancelled'] as const;
export type SessionStatus = typeof SESSION_STATUS_OPTIONS[number];

export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];

export const ATTENDANCE_METHOD_OPTIONS = ['manual', 'qr_code'] as const;
export type AttendanceMethod = typeof ATTENDANCE_METHOD_OPTIONS[number];

export const APPEAL_STATUS_OPTIONS = ['pending', 'approved', 'rejected'] as const;
export type AppealStatus = typeof APPEAL_STATUS_OPTIONS[number];

export const APPROVAL_STATUS_OPTIONS = ['approved', 'rejected'] as const;
export type ApprovalStatus = typeof APPROVAL_STATUS_OPTIONS[number];

export const USER_ROLE_OPTIONS = ['student', 'teacher'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];

export const USER_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];

export interface ClassListParams {
  teacher_id?: string;
  status?: ClassStatus;
  page?: number;
  page_size?: number;
}

export interface SessionListParams {
  status?: SessionStatus;
  date_from?: string;
  date_to?: string;
}

export interface AttendanceListParams {
  status?: AttendanceStatus;
}

export interface AppealListParams {
  student_id?: string;
  status?: AppealStatus[];
  page?: number;
}

export interface ReportParams {
  class_id?: string;
  student_id?: string;
  date_from?: string;
  date_to?: string;
  format?: 'json' | 'csv' | 'pdf';
}

export interface UserListParams {
  role?: UserRole;
  class_id?: string;
  search?: string;
  page?: number;
}