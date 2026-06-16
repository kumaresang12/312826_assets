export const STUDENT_STATUS_OPTIONS = ['active', 'inactive', 'graduated', 'suspended', 'withdrawn'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'excused', 'sick'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export const SEMESTER_OPTIONS = ['fall', 'spring', 'summer'] as const;
export type Semester = typeof SEMESTER_OPTIONS[number];
export const RISK_LEVEL_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type RiskLevel = typeof RISK_LEVEL_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['student', 'attendance', 'course', 'enrollment'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export const AUDIT_ACTION_OPTIONS = ['create', 'update', 'delete'] as const;
export type AuditAction = typeof AUDIT_ACTION_OPTIONS[number];
export const TREND_PERIOD_OPTIONS = ['daily', 'weekly', 'monthly'] as const;
export type TrendPeriod = typeof TREND_PERIOD_OPTIONS[number];
export interface StudentResponse {
  id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  date_of_birth: string;
  address: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  program: string | null;
  major: string | null;
  enrollment_date: string | null;
  expected_graduation: string | null;
  status: StudentStatus;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  emergency_contact_relationship: string | null;
  attendance_percentage: number | null;
  created_at: string;
  updated_at: string;
}
export interface StudentCreateRequest {
  student_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  date_of_birth: string;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  program?: string;
  major?: string;
  enrollment_date?: string;
  expected_graduation?: string;
  status?: StudentStatus;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  emergency_contact_relationship?: string;
}
export interface StudentUpdateRequest {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  program?: string;
  major?: string;
  expected_graduation?: string;
  status?: StudentStatus;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  emergency_contact_relationship?: string;
}
export interface StudentListResponse {
  items: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface StudentListParams {
  search?: string;
  status?: StudentStatus;
  program?: string;
  attendance_below?: number;
  sort_by?: 'last_name' | 'first_name' | 'student_id' | 'created_at' | 'attendance_percentage';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface CourseResponse {
  id: string;
  course_code: string;
  name: string;
  description: string | null;
  department: string;
  credits: number | null;
  semester: Semester;
  academic_year: string;
  instructor_name: string | null;
  schedule: string | null;
  location: string | null;
  max_enrollment: number | null;
  current_enrollment: number | null;
  average_attendance: number | null;
  created_at: string;
  updated_at: string;
}
export interface CourseCreateRequest {
  course_code: string;
  name: string;
  description?: string;
  department: string;
  credits?: number;
  semester: Semester;
  academic_year: string;
  instructor_name?: string;
  schedule?: string;
  location?: string;
  max_enrollment?: number;
}
export interface CourseUpdateRequest {
  name?: string;
  description?: string;
  instructor_name?: string;
  schedule?: string;
  location?: string;
  max_enrollment?: number;
}
export interface CourseListResponse {
  items: CourseResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface CourseListParams {
  search?: string;
  department?: string;
  semester?: Semester;
  academic_year?: string;
  instructor_id?: string;
  sort_by?: 'course_code' | 'name' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface EnrollmentResponse {
  id: string;
  student_id: string;
  course_id: string;
  student_name: string;
  student_number: string;
  course_code: string;
  course_name: string;
  enrollment_date: string;
  attendance_percentage: number | null;
  created_at: string;
}
export interface EnrollmentCreateRequest {
  student_id: string;
}
export interface EnrollmentListResponse {
  items: EnrollmentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AttendanceResponse {
  id: string;
  student_id: string;
  course_id: string;
  student_name: string;
  student_number: string;
  course_code: string;
  course_name: string;
  attendance_date: string;
  status: AttendanceStatus;
  notes: string | null;
  minutes_late: number | null;
  recorded_by: string | null;
  last_modified_by: string | null;
  modification_reason: string | null;
  created_at: string;
  updated_at: string;
}
export interface AttendanceCreateRequest {
  student_id: string;
  course_id: string;
  attendance_date: string;
  status: AttendanceStatus;
  notes?: string;
  minutes_late?: number;
}
export interface AttendanceUpdateRequest {
  status: AttendanceStatus;
  notes?: string;
  minutes_late?: number;
  modification_reason: string;
}
export interface AttendanceListResponse {
  items: AttendanceResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AttendanceListParams {
  course_id?: string;
  student_id?: string;
  status?: AttendanceStatus;
  date?: string;
  start_date?: string;
  end_date?: string;
  sort_by?: 'attendance_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface BulkAttendanceRecord {
  student_id: string;
  status: AttendanceStatus;
  notes?: string;
  minutes_late?: number;
}
export interface BulkAttendanceRequest {
  course_id: string;
  attendance_date: string;
  records: BulkAttendanceRecord[];
}
export interface BulkAttendanceResponse {
  success_count: number;
  failed_count: number;
  records: AttendanceResponse[];
  errors: { student_id: string; error: string }[];
}
export interface DashboardOverviewResponse {
  total_students: number;
  active_students: number;
  total_courses: number;
  overall_attendance_rate: number;
  at_risk_student_count: number;
  todays_attendance_count: number;
  todays_present_count: number;
  todays_absent_count: number;
  attendance_by_status: {
    present: number;
    absent: number;
    late: number;
    excused: number;
    sick: number;
  };
  last_updated: string;
}
export interface AtRiskStudentResponse {
  id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  email: string;
  program: string | null;
  attendance_percentage: number;
  total_absences: number;
  consecutive_absences: number;
  risk_level: RiskLevel;
}
export interface AtRiskStudentListResponse {
  items: AtRiskStudentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AtRiskParams {
  threshold?: number;
  course_id?: string;
  page?: number;
  page_size?: number;
}
export interface TrendDataPoint {
  date: string;
  attendance_rate: number;
  present_count: number;
  absent_count: number;
  total_count: number;
}
export interface AttendanceTrendsResponse {
  period: TrendPeriod;
  data_points: TrendDataPoint[];
}
export interface TrendParams {
  course_id?: string;
  period?: TrendPeriod;
  start_date?: string;
  end_date?: string;
}
export interface CoursePerformanceResponse {
  course_id: string;
  course_code: string;
  course_name: string;
  department: string;
  instructor_name: string | null;
  enrolled_students: number;
  attendance_rate: number;
  at_risk_count: number;
}
export interface CoursePerformanceListResponse {
  items: CoursePerformanceResponse[];
}
export interface CoursePerformanceParams {
  department?: string;
  semester?: Semester;
}
export interface AttendanceReportResponse {
  report_period: {
    start_date: string;
    end_date: string;
  };
  summary: {
    total_records: number;
    overall_attendance_rate: number;
    by_status: {
      present: number;
      absent: number;
      late: number;
      excused: number;
      sick: number;
    };
  };
  records: AttendanceResponse[];
}
export interface ReportParams {
  course_id?: string;
  student_id?: string;
  start_date: string;
  end_date: string;
  format?: 'json' | 'csv';
}
export interface AuditLogResponse {
  id: string;
  entity_type: EntityType;
  entity_id: string;
  action: AuditAction;
  changes: Record<string, unknown>;
  performed_by: string | null;
  ip_address: string | null;
  created_at: string;
}
export interface AuditLogListResponse {
  items: AuditLogResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AuditLogParams {
  entity_type?: EntityType;
  entity_id?: string;
  action?: AuditAction;
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}