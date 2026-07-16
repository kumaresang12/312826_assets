export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface CreateUserRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  phone?: string;
  enrollment_id?: string;
  department_id?: string;
  role: 'admin' | 'teacher' | 'student' | 'department_head';
  status?: 'active' | 'inactive';
}

export interface UpdateUserRequest {
  first_name?: string;
  last_name?: string;
  phone?: string;
  enrollment_id?: string;
  department_id?: string;
  role?: 'admin' | 'teacher' | 'student' | 'department_head';
  status?: 'active' | 'inactive';
}

export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  enrollment_id: string | null;
  department_id: string | null;
  role: 'admin' | 'teacher' | 'student' | 'department_head';
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

export interface UserListResponse {
  data: UserResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CreateDepartmentRequest {
  name: string;
  code: string;
  description?: string;
}

export interface UpdateDepartmentRequest {
  name?: string;
  code?: string;
  description?: string;
}

export interface DepartmentResponse {
  id: string;
  name: string;
  code: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface DepartmentListResponse {
  data: DepartmentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CreateClassRequest {
  name: string;
  code: string;
  department_id: string;
  teacher_id: string;
  capacity?: number;
  location?: string;
  description?: string;
}

export interface UpdateClassRequest {
  name?: string;
  code?: string;
  teacher_id?: string;
  capacity?: number;
  location?: string;
  description?: string;
  status?: 'active' | 'archived';
}

export interface ClassResponse {
  id: string;
  name: string;
  code: string;
  department_id: string;
  teacher_id: string;
  capacity: number | null;
  location: string | null;
  description: string | null;
  status: 'active' | 'archived';
  created_at: string;
  updated_at: string;
}

export interface ClassListResponse {
  data: ClassResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CreateSessionRequest {
  class_id: string;
  session_date: string;
  start_time: string;
  end_time: string;
  location?: string;
  latitude?: number;
  longitude?: number;
  geo_fence_radius?: number;
}

export interface UpdateSessionRequest {
  session_date?: string;
  start_time?: string;
  end_time?: string;
  location?: string;
  latitude?: number;
  longitude?: number;
  geo_fence_radius?: number;
}

export interface SessionResponse {
  id: string;
  class_id: string;
  session_date: string;
  start_time: string;
  end_time: string;
  location: string | null;
  latitude: number | null;
  longitude: number | null;
  geo_fence_radius: number;
  status: 'scheduled' | 'active' | 'completed' | 'cancelled';
  qr_code_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface SessionListResponse {
  data: SessionResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface MarkAttendanceQRRequest {
  qr_code: string;
  user_id: string;
}

export interface MarkAttendanceGPSRequest {
  session_id: string;
  user_id: string;
  latitude: number;
  longitude: number;
  accuracy: number;
}

export interface MarkAttendanceManualRequest {
  session_id: string;
  user_id: string;
  status: 'present' | 'late' | 'absent' | 'excused_absent';
  reason?: string;
}

export interface AttendanceResponse {
  id: string;
  session_id: string;
  user_id: string;
  status: 'present' | 'late' | 'absent' | 'excused_absent';
  marked_at: string;
  method: 'qr' | 'gps' | 'manual';
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  reason: string | null;
  modified_at: string | null;
  modified_by: string | null;
  created_at: string;
}

export interface AttendanceListResponse {
  data: AttendanceResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AttendanceSummaryResponse {
  summary: {
    total_sessions: number;
    present_count: number;
    late_count: number;
    absent_count: number;
    excused_count: number;
    attendance_rate: number;
  };
}

export interface ClassAttendanceResponse {
  class_info: ClassResponse;
  sessions: SessionResponse[];
  students: {
    student: UserResponse;
    attendance_records: AttendanceResponse[];
  }[];
}

export const ROLE_OPTIONS = ['admin', 'teacher', 'student', 'department_head'] as const;
export type Role = typeof ROLE_OPTIONS[number];

export const STATUS_OPTIONS = ['active', 'inactive'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const CLASS_STATUS_OPTIONS = ['active', 'archived'] as const;
export type ClassStatus = typeof CLASS_STATUS_OPTIONS[number];

export const SESSION_STATUS_OPTIONS = ['scheduled', 'active', 'completed', 'cancelled'] as const;
export type SessionStatus = typeof SESSION_STATUS_OPTIONS[number];

export const ATTENDANCE_STATUS_OPTIONS = ['present', 'late', 'absent', 'excused_absent'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];

export const METHOD_OPTIONS = ['qr', 'gps', 'manual'] as const;
export type Method = typeof METHOD_OPTIONS[number];

export const FORMAT_OPTIONS = ['pdf', 'csv'] as const;
export type Format = typeof FORMAT_OPTIONS[number];

export const REPORT_TYPE_OPTIONS = ['summary', 'class'] as const;
export type ReportType = typeof REPORT_TYPE_OPTIONS[number];

export interface UserListParams {
  role?: Role;
  department_id?: string;
  status?: Status;
  page?: number;
  page_size?: number;
}

export interface ClassListParams {
  department_id?: string;
  teacher_id?: string;
  status?: ClassStatus;
  page?: number;
  page_size?: number;
}

export interface SessionListParams {
  class_id?: string;
  status?: SessionStatus;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface AttendanceListParams {
  session_id?: string;
  user_id?: string;
  status?: AttendanceStatus[];
  page?: number;
  page_size?: number;
}