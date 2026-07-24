export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface LoginResponse {
  token: string;
  user: {
    id: string;
    email: string;
    name: string;
    role: 'parent' | 'teacher' | 'admin';
  };
}

export interface StudentCreateRequest {
  first_name: string;
  last_name: string;
  student_id: string;
  class_id: string;
  date_of_birth?: string;
  parent_email?: string;
  phone?: string;
}

export interface StudentUpdateRequest {
  first_name?: string;
  last_name?: string;
  class_id?: string;
  date_of_birth?: string;
  parent_email?: string;
  phone?: string;
}

export interface StudentResponse {
  id: string;
  first_name: string;
  last_name: string;
  student_id: string;
  class_id: string;
  class_name: string;
  date_of_birth: string;
  parent_email: string;
  phone: string;
  attendance_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface StudentsListResponse {
  students: StudentResponse[];
  pagination: PaginationInfo;
}

export interface StudentListParams {
  class_id?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'excused'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];

export interface AttendanceCreateRequest {
  student_id: string;
  class_id: string;
  date: string;
  status: AttendanceStatus;
  notes?: string;
}

export interface AttendanceUpdateRequest {
  status?: AttendanceStatus;
  notes?: string;
}

export interface AttendanceResponse {
  id: string;
  student_id: string;
  student_name: string;
  class_id: string;
  class_name: string;
  date: string;
  status: AttendanceStatus;
  notes: string;
  marked_by: string;
  created_at: string;
  updated_at: string;
}

export interface AttendanceListResponse {
  attendance: AttendanceResponse[];
  pagination: PaginationInfo;
}

export interface AttendanceListParams {
  student_id?: string;
  class_id?: string;
  date_from?: string;
  date_to?: string;
  status?: AttendanceStatus;
  page?: number;
  page_size?: number;
}

export interface BulkAttendanceRequest {
  class_id: string;
  date: string;
  attendance_records: {
    student_id: string;
    status: AttendanceStatus;
    notes?: string;
  }[];
}

export interface BulkAttendanceResponse {
  success_count: number;
  error_count: number;
  errors: {
    student_id: string;
    error: string;
  }[];
}

export const ABSENCE_REQUEST_STATUS_OPTIONS = ['pending', 'approved', 'rejected'] as const;
export type AbsenceRequestStatus = typeof ABSENCE_REQUEST_STATUS_OPTIONS[number];

export interface AbsenceRequestCreateRequest {
  student_id: string;
  date_from: string;
  date_to: string;
  reason: string;
  document_url?: string;
}

export interface AbsenceRequestUpdateRequest {
  status?: AbsenceRequestStatus;
  admin_notes?: string;
}

export interface AbsenceRequestResponse {
  id: string;
  student_id: string;
  student_name: string;
  date_from: string;
  date_to: string;
  reason: string;
  document_url: string;
  status: AbsenceRequestStatus;
  admin_notes: string;
  submitted_by: string;
  created_at: string;
  updated_at: string;
}

export interface AbsenceRequestListResponse {
  absence_requests: AbsenceRequestResponse[];
  pagination: PaginationInfo;
}

export interface AbsenceRequestListParams {
  student_id?: string;
  status?: AbsenceRequestStatus;
  page?: number;
  page_size?: number;
}

export interface ClassResponse {
  id: string;
  name: string;
  grade: string;
  teacher_id: string;
  teacher_name: string;
  student_count: number;
  created_at: string;
}

export interface ClassListResponse {
  classes: ClassResponse[];
  pagination: PaginationInfo;
}

export interface ClassListParams {
  teacher_id?: string;
  page?: number;
  page_size?: number;
}

export interface AttendanceSummaryResponse {
  total_days: number;
  present_days: number;
  absent_days: number;
  late_days: number;
  excused_days: number;
  attendance_percentage: number;
  period_from: string;
  period_to: string;
}

export interface AttendanceSummaryParams {
  student_id?: string;
  class_id?: string;
  date_from?: string;
  date_to?: string;
}

export interface PaginationInfo {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}