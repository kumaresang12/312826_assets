export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export const STUDENT_STATUS_OPTIONS = ['active', 'inactive', 'graduated', 'withdrawn', 'suspended'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export interface StudentCreateRequest {
  student_id?: string;
  first_name: string;
  last_name: string;
  middle_name?: string | null;
  email: string;
  phone?: string | null;
  date_of_birth: string;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  zip_code?: string | null;
  program: string;
  enrollment_date: string;
  status?: StudentStatus;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  emergency_contact_relationship?: string | null;
  custom_fields?: Record<string, unknown> | null;
}
export interface StudentUpdateRequest {
  first_name?: string;
  last_name?: string;
  middle_name?: string | null;
  email?: string;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  zip_code?: string | null;
  program?: string;
  status?: StudentStatus;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  emergency_contact_relationship?: string | null;
  custom_fields?: Record<string, unknown> | null;
}
export interface StudentResponse {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  middle_name: string | null;
  email: string;
  phone: string | null;
  date_of_birth: string;
  address: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  program: string;
  enrollment_date: string;
  status: StudentStatus;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  emergency_contact_relationship: string | null;
  custom_fields: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}
export interface StudentListParams {
  search?: string;
  status?: string[];
  program?: string;
  enrollment_year?: number;
  sort_by?: 'last_name' | 'first_name' | 'student_id' | 'enrollment_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface StudentListResponse {
  total: number;
  page: number;
  page_size: number;
  items: StudentResponse[];
}
export interface ClassCreateRequest {
  class_code: string;
  class_name: string;
  term: string;
  instructor_id: string;
  schedule?: string | null;
  room?: string | null;
  max_capacity: number;
  start_date: string;
  end_date: string;
}
export interface ClassUpdateRequest {
  class_name?: string;
  instructor_id?: string;
  schedule?: string | null;
  room?: string | null;
  max_capacity?: number;
  start_date?: string;
  end_date?: string;
}
export interface ClassResponse {
  id: string;
  class_code: string;
  class_name: string;
  term: string;
  instructor_id: string;
  instructor_name: string;
  schedule: string | null;
  room: string | null;
  max_capacity: number;
  enrolled_count: number;
  start_date: string;
  end_date: string;
  created_at: string;
  updated_at: string;
}
export interface ClassListParams {
  search?: string;
  term?: string;
  instructor_id?: string;
  page?: number;
  page_size?: number;
}
export interface ClassListResponse {
  total: number;
  page: number;
  page_size: number;
  items: ClassResponse[];
}
export interface RosterStudentResponse {
  student_id: string;
  student_name: string;
  enrollment_id: string;
  enrollment_date: string;
  attendance_percentage: number;
}
export interface EnrollmentCreateRequest {
  student_id: string;
  class_id: string;
  enrollment_date: string;
}
export interface EnrollmentResponse {
  id: string;
  student_id: string;
  class_id: string;
  enrollment_date: string;
  created_at: string;
}
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'excused', 'sick'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export interface AttendanceCreateRequest {
  student_id: string;
  class_id: string;
  date: string;
  status: AttendanceStatus;
  notes?: string | null;
}
export interface AttendanceUpdateRequest {
  status?: AttendanceStatus;
  notes?: string | null;
}
export interface AttendanceResponse {
  id: string;
  student_id: string;
  student_name: string;
  class_id: string;
  class_name: string;
  date: string;
  status: AttendanceStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
  modified_by: string | null;
}
export interface AttendanceListParams {
  class_id?: string;
  student_id?: string;
  date_from?: string;
  date_to?: string;
  status?: AttendanceStatus;
  page?: number;
  page_size?: number;
}
export interface AttendanceListResponse {
  total: number;
  page: number;
  page_size: number;
  items: AttendanceResponse[];
}
export interface AttendanceBulkCreateRequest {
  class_id: string;
  date: string;
  records: {
    student_id: string;
    status: AttendanceStatus;
    notes?: string | null;
  }[];
}
export interface DashboardAnalyticsResponse {
  total_students: number;
  active_students: number;
  total_classes: number;
  overall_attendance_rate: number;
  at_risk_count: number;
  attendance_by_status: {
    present?: number;
    absent?: number;
    late?: number;
    excused?: number;
    sick?: number;
  };
  recent_attendance_trend: {
    date: string;
    rate: number;
  }[];
}
export interface AttendanceSummaryResponse {
  summary: {
    id: string;
    name: string;
    total_sessions: number;
    present_count: number;
    absent_count: number;
    late_count: number;
    excused_count: number;
    sick_count: number;
    attendance_percentage: number;
  }[];
}
export interface AtRiskStudentItem {
  student_id: string;
  student_name: string;
  program: string;
  attendance_percentage: number;
  risk_score: number;
  classes: {
    class_id: string;
    class_name: string;
    attendance_percentage: number;
  }[];
}
export interface AtRiskStudentsResponse {
  total: number;
  page: number;
  page_size: number;
  items: AtRiskStudentItem[];
}
export const REPORT_TYPE_OPTIONS = ['student_roster', 'attendance_summary', 'at_risk_students', 'class_performance'] as const;
export type ReportType = typeof REPORT_TYPE_OPTIONS[number];
export const REPORT_FORMAT_OPTIONS = ['csv', 'xlsx', 'pdf'] as const;
export type ReportFormat = typeof REPORT_FORMAT_OPTIONS[number];
export const REPORT_STATUS_OPTIONS = ['pending', 'processing', 'completed', 'failed'] as const;
export type ReportStatus = typeof REPORT_STATUS_OPTIONS[number];
export interface ReportGenerateRequest {
  report_type: ReportType;
  format: ReportFormat;
  filters?: {
    class_id?: string;
    program?: string;
    date_from?: string;
    date_to?: string;
  } | null;
}
export interface ReportGenerateResponse {
  report_id: string;
  status: ReportStatus;
  estimated_completion_time: string | null;
}
export interface ReportResponse {
  id: string;
  report_type: ReportType;
  format: ReportFormat;
  status: ReportStatus;
  download_url: string | null;
  file_size: number | null;
  error_message: string | null;
  created_at: string;
  completed_at: string | null;
}
export const SYNC_TYPE_OPTIONS = ['full', 'incremental'] as const;
export type SyncType = typeof SYNC_TYPE_OPTIONS[number];
export interface SyncStudentsRequest {
  sync_type?: SyncType;
  modified_since?: string | null;
}
export interface SyncAttendanceRequest {
  date_from: string;
  date_to: string;
  class_id?: string | null;
}
export const SYNC_JOB_STATUS_OPTIONS = ['pending', 'running', 'completed', 'failed'] as const;
export type SyncJobStatus = typeof SYNC_JOB_STATUS_OPTIONS[number];
export interface SyncJobResponse {
  job_id: string;
  sync_type: 'students' | 'attendance' | 'classes';
  direction: 'inbound' | 'outbound';
  status: SyncJobStatus;
  total_records: number | null;
  processed_records: number | null;
  failed_records: number | null;
  error_message: string | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
}
export const ALERT_TYPE_OPTIONS = ['low_attendance', 'at_risk', 'sync_failure'] as const;
export type AlertType = typeof ALERT_TYPE_OPTIONS[number];
export const ALERT_STATUS_OPTIONS = ['active', 'acknowledged', 'resolved'] as const;
export type AlertStatus = typeof ALERT_STATUS_OPTIONS[number];
export interface AlertResponse {
  id: string;
  type: AlertType;
  status: AlertStatus;
  student_id: string | null;
  student_name: string | null;
  class_id: string | null;
  message: string;
  details: Record<string, unknown> | null;
  created_at: string;
  acknowledged_at: string | null;
  acknowledged_by: string | null;
}
export interface AlertListParams {
  type?: string[];
  status?: string[];
  student_id?: string;
  page?: number;
  page_size?: number;
}
export interface AlertListResponse {
  total: number;
  page: number;
  page_size: number;
  items: AlertResponse[];
}