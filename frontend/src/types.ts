export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface LoginResponse {
  teacher: TeacherResponse;
  token: string;
}

export interface TeacherResponse {
  id: string;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  role: 'teacher' | 'administrator' | 'school_administrator' | 'office_staff';
  created_at: string;
  updated_at: string;
}

export const ROLE_OPTIONS = ['teacher', 'administrator', 'school_administrator', 'office_staff'] as const;
export type Role = typeof ROLE_OPTIONS[number];

export interface DashboardResponse {
  classes_today: number;
  attendance_summary: {
    marked: number;
    pending: number;
  };
  recent_classes: ClassResponse[];
}

export interface ClassResponse {
  id: string;
  name: string;
  grade: string;
  section: string;
  subject: string;
  student_count: number;
  attendance_marked_today?: boolean;
  created_at: string;
  updated_at: string;
}

export interface ClassListResponse {
  items: ClassResponse[];
  total: number;
  page: number;
  page_size: number;
  has_more: boolean;
}

export interface ClassListParams {
  page?: number;
  page_size?: number;
}

export interface StudentResponse {
  id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  grade: string;
  section: string;
  status: 'active' | 'inactive' | 'on_leave' | 'transferred';
  enrollment_date: string;
  created_at: string;
  updated_at: string;
}

export const STATUS_OPTIONS = ['active', 'inactive', 'on_leave', 'transferred'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export interface StudentCreateRequest {
  student_number: string;
  first_name: string;
  last_name: string;
  grade: string;
  section: string;
  status?: 'active' | 'inactive' | 'on_leave' | 'transferred';
  enrollment_date: string;
}

export interface StudentUpdateRequest {
  first_name?: string;
  last_name?: string;
  grade?: string;
  section?: string;
  status?: 'active' | 'inactive' | 'on_leave' | 'transferred';
}

export interface RosterResponse {
  items: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
  has_more: boolean;
}

export interface RosterParams {
  page?: number;
  page_size?: number;
  search?: string;
  status?: 'active' | 'inactive' | 'on_leave' | 'transferred';
}

export interface AttendanceRecordResponse {
  id: string;
  class_id: string;
  date: string;
  submitted: boolean;
  submitted_at: string | null;
  attendance_details: AttendanceDetailResponse[];
  created_at: string;
  updated_at: string;
}

export interface AttendanceDetailResponse {
  id: string;
  student_id: string;
  status: 'present' | 'absent' | 'tardy' | 'excused' | 'not_marked';
  notes: string | null;
  student?: StudentResponse;
  created_at: string;
  updated_at: string;
}

export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'tardy', 'excused', 'not_marked'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];

export interface AttendanceRecordCreateRequest {
  class_id: string;
  date: string;
}

export interface AttendanceRecordListResponse {
  items: AttendanceRecordResponse[];
  total: number;
  page: number;
  page_size: number;
  has_more: boolean;
}

export interface AttendanceRecordListParams {
  class_id?: string;
  student_id?: string;
  date_from?: string;
  date_to?: string;
  status?: 'present' | 'absent' | 'tardy' | 'excused' | 'not_marked';
  page?: number;
  page_size?: number;
}

export interface AttendanceMarkRequest {
  record_id: string;
  attendance_marks: {
    student_id: string;
    status: 'present' | 'absent' | 'tardy' | 'excused' | 'not_marked';
    notes?: string | null;
  }[];
}

export interface AttendanceMarkResponse {
  record_id: string;
  marked_count: number;
  total_students: number;
  message?: string;
}

export interface BulkAttendanceRequest {
  record_id: string;
  action: 'mark_all_present' | 'mark_all_absent' | 'clear_all' | 'undo_last';
  student_ids?: string[];
}

export const BULK_ACTION_OPTIONS = ['mark_all_present', 'mark_all_absent', 'clear_all', 'undo_last'] as const;
export type BulkAction = typeof BULK_ACTION_OPTIONS[number];

export interface BulkAttendanceResponse {
  affected_count: number;
  message: string;
}

export interface DailySummaryResponse {
  date: string;
  total_students: number;
  present: number;
  absent: number;
  tardy: number;
  excused: number;
  not_marked: number;
  classes?: {
    class_id: string;
    class_name: string;
    submitted: boolean;
  }[];
}

export interface DailySummaryParams {
  date: string;
  class_id?: string;
}

export interface StudentAttendanceReportResponse {
  student: StudentResponse;
  date_range: {
    from: string;
    to: string;
  };
  total_days: number;
  present_days: number;
  absent_days: number;
  tardy_days: number;
  excused_days: number;
  attendance_rate: number;
  records: {
    date: string;
    status: 'present' | 'absent' | 'tardy' | 'excused' | 'not_marked';
    notes: string | null;
  }[];
}

export interface StudentAttendanceReportParams {
  student_id: string;
  date_from: string;
  date_to: string;
}