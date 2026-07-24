export interface UserRequest {
  email: string;
  first_name: string;
  last_name: string;
  role: 'teacher' | 'student' | 'admin';
  phone?: string;
  status?: 'active' | 'inactive';
}

export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: 'teacher' | 'student' | 'admin';
  phone?: string;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

export interface ClassRequest {
  name: string;
  description?: string;
  teacher_id: string;
  schedule: string;
  capacity: number;
  status?: 'active' | 'archived';
}

export interface ClassResponse {
  id: string;
  name: string;
  description?: string;
  teacher_id: string;
  teacher_name: string;
  schedule: string;
  capacity: number;
  enrolled_count: number;
  status: 'active' | 'archived';
  created_at: string;
  updated_at: string;
}

export interface EnrollmentRequest {
  student_id: string;
  class_id: string;
}

export interface EnrollmentResponse {
  id: string;
  student_id: string;
  student_name: string;
  class_id: string;
  class_name: string;
  status: 'active' | 'dropped';
  enrolled_at: string;
}

export interface AttendanceRequest {
  student_id: string;
  class_id: string;
  date: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  notes?: string;
}

export interface AttendanceResponse {
  id: string;
  student_id: string;
  student_name: string;
  class_id: string;
  class_name: string;
  date: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  notes?: string;
  marked_by: string;
  marked_by_name: string;
  created_at: string;
  updated_at: string;
}

export interface CorrectionRequestRequest {
  attendance_id: string;
  requested_status: 'present' | 'absent' | 'late' | 'excused';
  reason: string;
  supporting_documents?: string;
}

export interface CorrectionRequestResponse {
  id: string;
  attendance_id: string;
  student_id: string;
  student_name: string;
  class_name: string;
  attendance_date: string;
  original_status: 'present' | 'absent' | 'late' | 'excused';
  requested_status: 'present' | 'absent' | 'late' | 'excused';
  reason: string;
  supporting_documents?: string;
  status: 'pending' | 'approved' | 'rejected';
  admin_notes?: string;
  reviewed_by?: string;
  reviewed_at?: string;
  created_at: string;
}

export interface AttendanceSummaryResponse {
  total_days: number;
  present_days: number;
  absent_days: number;
  late_days: number;
  excused_days: number;
  attendance_rate: number;
  class_breakdown: Array<{
    class_id: string;
    class_name: string;
    present: number;
    absent: number;
    late: number;
    excused: number;
    rate: number;
  }>;
}

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface UserListParams {
  role?: 'teacher' | 'student' | 'admin';
  status?: 'active' | 'inactive';
  search?: string;
  page?: number;
  page_size?: number;
}

export interface UserListResponse {
  users: UserResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ClassListParams {
  teacher_id?: string;
  status?: 'active' | 'archived';
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ClassListResponse {
  classes: ClassResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface EnrollmentListParams {
  class_id?: string;
  student_id?: string;
  status?: 'active' | 'dropped';
  page?: number;
  page_size?: number;
}

export interface EnrollmentListResponse {
  enrollments: EnrollmentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AttendanceListParams {
  class_id?: string;
  student_id?: string;
  date_from?: string;
  date_to?: string;
  status?: string[];
  page?: number;
  page_size?: number;
}

export interface AttendanceListResponse {
  records: AttendanceResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CorrectionRequestListParams {
  student_id?: string;
  status?: 'pending' | 'approved' | 'rejected';
  page?: number;
  page_size?: number;
}

export interface CorrectionRequestListResponse {
  requests: CorrectionRequestResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const ROLE_OPTIONS = ['teacher', 'student', 'admin'] as const;
export type Role = typeof ROLE_OPTIONS[number];

export const STATUS_OPTIONS = ['active', 'inactive'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const CLASS_STATUS_OPTIONS = ['active', 'archived'] as const;
export type ClassStatus = typeof CLASS_STATUS_OPTIONS[number];

export const ENROLLMENT_STATUS_OPTIONS = ['active', 'dropped'] as const;
export type EnrollmentStatus = typeof ENROLLMENT_STATUS_OPTIONS[number];

export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'excused'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];

export const CORRECTION_STATUS_OPTIONS = ['pending', 'approved', 'rejected'] as const;
export type CorrectionStatus = typeof CORRECTION_STATUS_OPTIONS[number];