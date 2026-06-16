export const STUDENT_STATUS_OPTIONS = ['active', 'inactive', 'graduated', 'withdrawn'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'excused', 'sick'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export const REPORT_TYPE_OPTIONS = ['attendance_summary', 'student_roster', 'at_risk_analysis', 'course_performance'] as const;
export type ReportType = typeof REPORT_TYPE_OPTIONS[number];
export const REPORT_FORMAT_OPTIONS = ['csv', 'xlsx', 'pdf'] as const;
export type ReportFormat = typeof REPORT_FORMAT_OPTIONS[number];
export const REPORT_STATUS_OPTIONS = ['pending', 'processing', 'completed', 'failed'] as const;
export type ReportStatus = typeof REPORT_STATUS_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}
export interface StudentCreateRequest {
  student_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  date_of_birth: string;
  status: StudentStatus;
  program?: string | null;
  address?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  emergency_contact_relationship?: string | null;
}
export interface StudentUpdateRequest {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string | null;
  status?: StudentStatus;
  program?: string | null;
  address?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  emergency_contact_relationship?: string | null;
}
export interface StudentResponse {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  date_of_birth: string;
  status: StudentStatus;
  program: string | null;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  emergency_contact_relationship: string | null;
  attendance_rate: number;
  created_at: string;
  updated_at: string;
}
export interface StudentListParams {
  search?: string;
  status?: StudentStatus;
  program?: string;
  sort_by?: 'last_name' | 'student_id' | 'created_at' | 'attendance_rate';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface StudentListResponse {
  items: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}
export interface AttendanceCreateRequest {
  student_id: string;
  course_id: string;
  date: string;
  status: AttendanceStatus;
  notes?: string | null;
}
export interface AttendanceUpdateRequest {
  status: AttendanceStatus;
  notes?: string | null;
}
export interface AttendanceResponse {
  id: string;
  student_id: string;
  course_id: string;
  date: string;
  status: AttendanceStatus;
  notes: string | null;
  student_name: string;
  course_name: string;
  modified_by: string | null;
  created_at: string;
  updated_at: string;
}
export interface AttendanceListParams {
  student_id?: string;
  course_id?: string;
  date_from?: string;
  date_to?: string;
  status?: AttendanceStatus;
  page?: number;
  page_size?: number;
}
export interface AttendanceListResponse {
  items: AttendanceResponse[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}
export interface CourseCreateRequest {
  course_code: string;
  name: string;
  department: string;
  description?: string | null;
}
export interface CourseUpdateRequest {
  name?: string;
  department?: string;
  description?: string | null;
}
export interface CourseResponse {
  id: string;
  course_code: string;
  name: string;
  department: string;
  description: string | null;
  enrolled_count: number;
  average_attendance: number;
  created_at: string;
  updated_at: string;
}
export interface CourseListParams {
  search?: string;
  department?: string;
  page?: number;
  page_size?: number;
}
export interface CourseListResponse {
  items: CourseResponse[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}
export interface DashboardMetrics {
  total_students: number;
  active_students: number;
  overall_attendance_rate: number;
  at_risk_count: number;
  total_courses: number;
  attendance_today: number;
  recent_alerts: Array<{
    student_id: string;
    student_name: string;
    attendance_rate: number;
    created_at: string;
  }>;
}
export interface AtRiskStudent {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  email: string;
  program: string | null;
  attendance_rate: number;
  risk_score: number;
  last_attended: string | null;
}
export interface AtRiskStudentListParams {
  threshold?: number;
  page?: number;
  page_size?: number;
}
export interface AtRiskStudentListResponse {
  items: AtRiskStudent[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}
export interface ReportRequest {
  report_type: ReportType;
  format: ReportFormat;
  date_from?: string | null;
  date_to?: string | null;
  student_ids?: string[] | null;
  course_ids?: string[] | null;
}
export interface ReportResponse {
  id: string;
  report_type: ReportType;
  format: ReportFormat;
  status: ReportStatus;
  file_url: string | null;
  error_message: string | null;
  created_at: string;
  completed_at: string | null;
}
export interface ImportResult {
  imported: number;
  failed: number;
  errors: Array<{
    row: number;
    message: string;
  }>;
}
export interface BulkAttendanceResult {
  created: number;
  failed: number;
  errors: Array<{
    index: number;
    message: string;
  }>;
}