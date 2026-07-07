export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface AttendanceRecordRequest {
  status: AttendanceStatus;
  notes?: string;
}

export interface AttendanceRecordResponse {
  id: string;
  student_id: string;
  class_id: string;
  status: AttendanceStatus;
  method: AttendanceMethod;
  location?: string;
  device_info?: string;
  notes?: string;
  checked_in_at?: string;
  created_at: string;
  updated_at: string;
}

export interface StudentRequest {
  first_name: string;
  last_name: string;
  email: string;
  student_number: string;
  phone?: string;
  status?: StudentStatus;
}

export interface StudentResponse {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  student_number: string;
  phone?: string;
  status: StudentStatus;
  created_at: string;
  updated_at: string;
}

export interface ClassRequest {
  name: string;
  course_code: string;
  instructor_id: string;
  start_time: string;
  end_time: string;
  location: string;
  max_capacity?: number;
  status?: ClassStatus;
}

export interface ClassResponse {
  id: string;
  name: string;
  course_code: string;
  instructor_id: string;
  start_time: string;
  end_time: string;
  location: string;
  max_capacity?: number;
  enrolled_count: number;
  status: ClassStatus;
  created_at: string;
  updated_at: string;
}

export interface AttendanceCheckinRequest {
  student_id: string;
  class_id: string;
  method: AttendanceMethod;
  qr_token?: string;
  biometric_data?: string;
  location?: string;
  device_info?: string;
}

export interface QRCodeResponse {
  qr_token: string;
  expires_at: string;
  qr_code_url: string;
}

export interface AttendanceSummaryReport {
  summary: {
    total_sessions: number;
    present_count: number;
    absent_count: number;
    late_count: number;
    attendance_rate: number;
  };
  daily_breakdown: Array<{
    date: string;
    present: number;
    absent: number;
    late: number;
  }>;
}

export interface AttendanceListParams {
  student_id?: string;
  class_id?: string;
  status?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface AttendanceListResponse {
  records: AttendanceRecordResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface StudentListParams {
  search?: string;
  status?: string;
  sort_by?: 'name' | 'student_number' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface StudentListResponse {
  students: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ClassListParams {
  search?: string;
  instructor_id?: string;
  status?: string;
  sort_by?: 'name' | 'start_time' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ClassListResponse {
  classes: ClassResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AttendanceSummaryParams {
  student_id?: string;
  class_id?: string;
  date_from?: string;
  date_to?: string;
  format?: 'json' | 'csv';
}

export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];

export const ATTENDANCE_METHOD_OPTIONS = ['qr_code', 'biometric', 'manual'] as const;
export type AttendanceMethod = typeof ATTENDANCE_METHOD_OPTIONS[number];

export const STUDENT_STATUS_OPTIONS = ['active', 'inactive', 'graduated'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];

export const CLASS_STATUS_OPTIONS = ['active', 'completed', 'cancelled'] as const;
export type ClassStatus = typeof CLASS_STATUS_OPTIONS[number];

export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];

export const STUDENT_SORT_OPTIONS = ['name', 'student_number', 'created_at'] as const;
export type StudentSortBy = typeof STUDENT_SORT_OPTIONS[number];

export const CLASS_SORT_OPTIONS = ['name', 'start_time', 'created_at'] as const;
export type ClassSortBy = typeof CLASS_SORT_OPTIONS[number];