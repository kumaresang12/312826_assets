export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export const USER_ROLE_OPTIONS = ['teacher', 'admin'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];

export interface UserResponse {
  id: string;
  username: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: UserResponse;
}

export interface StudentRequest {
  student_id: string;
  name: string;
  class_section: string;
  email?: string;
  phone?: string;
  is_active?: boolean;
}

export interface StudentResponse {
  id: string;
  student_id: string;
  name: string;
  class_section: string;
  email: string | null;
  phone: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface StudentListParams {
  class_section?: string;
  is_active?: boolean;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface StudentListResponse {
  data: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];

export interface AttendanceRequest {
  student_id: string;
  status: AttendanceStatus;
  notes?: string;
}

export interface AttendanceResponse {
  id: string;
  student_id: string;
  student_name: string;
  student_class_section?: string;
  attendance_date: string;
  status: AttendanceStatus;
  marked_by: string;
  marked_at: string;
  notes: string | null;
}

export interface AttendanceListParams {
  date?: string;
  date_from?: string;
  date_to?: string;
  student_id?: string;
  class_section?: string;
  status?: AttendanceStatus;
}

export interface MarkAttendanceRequest {
  attendance_date: string;
  records: AttendanceRequest[];
}

export interface AttendanceSummaryResponse {
  student_id: string;
  student_name: string;
  class_section: string;
  total_days: number;
  present_days: number;
  absent_days: number;
  late_days: number;
  attendance_rate: number;
}

export interface AttendanceSummaryParams {
  date_from: string;
  date_to: string;
  class_section?: string;
}

export interface ExportParams {
  date_from: string;
  date_to: string;
  class_section?: string;
}

export interface HealthResponse {
  status: string;
}