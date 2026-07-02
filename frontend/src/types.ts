export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}
export interface LoginRequest {
  email: string;
  password: string;
}
export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}
export interface RefreshTokenRequest {
  refresh_token: string;
}
export interface TeacherResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  created_at: string;
  updated_at: string;
}
export interface TeacherUpdateRequest {
  first_name?: string;
  last_name?: string;
}
export const CLASS_STATUS_OPTIONS = ['active', 'archived'] as const;
export type ClassStatus = typeof CLASS_STATUS_OPTIONS[number];
export interface ClassCreateRequest {
  name: string;
  description?: string;
  subject?: string;
  room?: string;
}
export interface ClassUpdateRequest {
  name?: string;
  description?: string;
  subject?: string;
  room?: string;
  status?: ClassStatus;
}
export interface ClassResponse {
  id: string;
  teacher_id: string;
  name: string;
  description: string | null;
  subject: string | null;
  room: string | null;
  status: ClassStatus;
  student_count: number;
  created_at: string;
  updated_at: string;
}
export interface ClassListResponse {
  items: ClassResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ClassListParams {
  search?: string;
  status?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface StudentCreateRequest {
  first_name: string;
  last_name: string;
  student_number?: string;
  email?: string | null;
}
export interface StudentUpdateRequest {
  first_name?: string;
  last_name?: string;
  student_number?: string;
  email?: string | null;
}
export interface StudentResponse {
  id: string;
  class_id: string;
  first_name: string;
  last_name: string;
  student_number: string | null;
  email: string | null;
  attendance_rate: number | null;
  created_at: string;
  updated_at: string;
}
export interface StudentListResponse {
  items: StudentResponse[];
  total: number;
}
export interface StudentListParams {
  search?: string;
  sort_by?: string;
  order?: string;
}
export interface ImportResultResponse {
  imported_count: number;
  failed_count: number;
  errors: Array<{ row?: number; message?: string }>;
}
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export interface AttendanceRecord {
  student_id: string;
  status: AttendanceStatus;
  notes?: string | null;
}
export interface AttendanceBulkRequest {
  date: string;
  records: AttendanceRecord[];
}
export interface AttendanceBulkMarkRequest {
  date: string;
  status: AttendanceStatus;
}
export interface AttendanceBulkResponse {
  records_created: number;
  records_updated: number;
}
export interface AttendanceUpdateRequest {
  status: AttendanceStatus;
  notes?: string | null;
}
export interface AttendanceResponse {
  id: string;
  student_id: string;
  class_id: string;
  date: string;
  status: AttendanceStatus;
  notes: string | null;
  student_name?: string;
  created_at: string;
  updated_at: string;
}
export interface AttendanceListResponse {
  items: AttendanceResponse[];
  total: number;
}
export interface AttendanceListParams {
  date?: string;
  start_date?: string;
  end_date?: string;
  student_id?: string;
  status?: string;
}
export interface StudentSummary {
  student_id: string;
  student_name: string;
  days_present: number;
  days_absent: number;
  attendance_rate: number;
}
export interface AttendanceSummaryResponse {
  class_id: string;
  total_students: number;
  total_days: number;
  overall_attendance_rate: number;
  student_summaries: StudentSummary[];
}
export interface AttendanceSummaryParams {
  start_date?: string;
  end_date?: string;
}
export interface DashboardStatsResponse {
  total_classes: number;
  total_students: number;
  active_classes: number;
  today_attendance_rate: number | null;
  classes_needing_attendance?: number;
}