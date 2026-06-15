export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}
export interface PaginationMeta {
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface LoginRequest {
  email: string;
  password: string;
}
export interface RefreshTokenRequest {
  refresh_token: string;
}
export interface AuthTokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  user: UserResponse;
  requires_mfa: boolean;
}
export interface MfaSetupResponse {
  secret: string;
  qr_code_url: string;
  backup_codes: string[];
}
export interface MfaVerifyRequest {
  code: string;
}
export const USER_ROLE_OPTIONS = ['faculty', 'administrator', 'student', 'system_admin'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];
export const USER_STATUS_OPTIONS = ['active', 'inactive', 'suspended'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];
export interface UserCreateRequest {
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  department_id?: string | null;
  phone?: string | null;
  employee_id?: string | null;
}
export interface UserUpdateRequest {
  first_name?: string;
  last_name?: string;
  role?: UserRole;
  department_id?: string | null;
  phone?: string | null;
  status?: UserStatus;
  employee_id?: string | null;
}
export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: UserRole;
  department_id: string | null;
  department_name: string | null;
  phone: string | null;
  employee_id: string | null;
  status: UserStatus;
  mfa_enabled: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface UserListResponse {
  items: UserResponse[];
  meta: PaginationMeta;
}
export interface UserListParams {
  search?: string;
  role?: UserRole;
  status?: UserStatus;
  department_id?: string;
  sort_by?: 'last_name' | 'email' | 'created_at' | 'last_login_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export const DEPARTMENT_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type DepartmentStatus = typeof DEPARTMENT_STATUS_OPTIONS[number];
export interface DepartmentCreateRequest {
  name: string;
  code: string;
  description?: string | null;
  head_user_id?: string | null;
}
export interface DepartmentUpdateRequest {
  name?: string;
  code?: string;
  description?: string | null;
  head_user_id?: string | null;
  status?: DepartmentStatus;
}
export interface DepartmentResponse {
  id: string;
  name: string;
  code: string;
  description: string | null;
  head_user_id: string | null;
  head_user_name: string | null;
  status: DepartmentStatus;
  student_count: number;
  course_count: number;
  faculty_count: number;
  created_at: string;
  updated_at: string;
}
export interface DepartmentListResponse {
  items: DepartmentResponse[];
  meta: PaginationMeta;
}
export interface DepartmentListParams {
  search?: string;
  status?: DepartmentStatus;
  sort_by?: 'name' | 'code' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export const STUDENT_STATUS_OPTIONS = ['active', 'inactive', 'graduated', 'withdrawn', 'suspended'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export interface StudentCreateRequest {
  student_id_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  date_of_birth?: string | null;
  grade_level?: string | null;
  department_id?: string | null;
  enrollment_date?: string | null;
  photo_url?: string | null;
  photo_privacy_enabled?: boolean;
  guardian_name?: string | null;
  guardian_email?: string | null;
  guardian_phone?: string | null;
  address?: string | null;
}
export interface StudentUpdateRequest {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string | null;
  date_of_birth?: string | null;
  grade_level?: string | null;
  department_id?: string | null;
  status?: StudentStatus;
  photo_url?: string | null;
  photo_privacy_enabled?: boolean;
  guardian_name?: string | null;
  guardian_email?: string | null;
  guardian_phone?: string | null;
  address?: string | null;
}
export interface StudentResponse {
  id: string;
  student_id_number: string;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  phone: string | null;
  date_of_birth: string | null;
  grade_level: string | null;
  department_id: string | null;
  department_name: string | null;
  status: StudentStatus;
  enrollment_date: string | null;
  photo_url: string | null;
  photo_privacy_enabled: boolean;
  guardian_name: string | null;
  guardian_email: string | null;
  guardian_phone: string | null;
  address: string | null;
  attendance_rate: number | null;
  at_risk: boolean;
  sis_external_id: string | null;
  created_at: string;
  updated_at: string;
}
export interface StudentListResponse {
  items: StudentResponse[];
  meta: PaginationMeta;
}
export interface StudentListParams {
  search?: string;
  student_id_number?: string;
  status?: StudentStatus;
  grade_level?: string;
  department_id?: string;
  enrollment_year?: number;
  at_risk?: boolean;
  sort_by?: 'last_name' | 'student_id_number' | 'created_at' | 'attendance_rate';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export const TERM_STATUS_OPTIONS = ['upcoming', 'active', 'completed'] as const;
export type TermStatus = typeof TERM_STATUS_OPTIONS[number];
export interface TermCreateRequest {
  name: string;
  start_date: string;
  end_date: string;
  academic_year: string;
  description?: string | null;
}
export interface TermUpdateRequest {
  name?: string;
  start_date?: string;
  end_date?: string;
  academic_year?: string;
  description?: string | null;
  status?: TermStatus;
}
export interface TermResponse {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  academic_year: string;
  description: string | null;
  status: TermStatus;
  course_count: number;
  created_at: string;
  updated_at: string;
}
export interface TermListResponse {
  items: TermResponse[];
  meta: PaginationMeta;
}
export interface TermListParams {
  search?: string;
  status?: TermStatus;
  academic_year?: string;
  sort_by?: 'name' | 'start_date' | 'end_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export const COURSE_STATUS_OPTIONS = ['active', 'inactive', 'completed', 'cancelled'] as const;
export type CourseStatus = typeof COURSE_STATUS_OPTIONS[number];
export interface CourseCreateRequest {
  course_code: string;
  course_name: string;
  description?: string | null;
  department_id?: string | null;
  term_id: string;
  instructor_id?: string | null;
  credits?: number | null;
  max_enrollment?: number | null;
  location?: string | null;
  schedule?: string | null;
}
export interface CourseUpdateRequest {
  course_name?: string;
  description?: string | null;
  department_id?: string | null;
  instructor_id?: string | null;
  credits?: number | null;
  max_enrollment?: number | null;
  location?: string | null;
  schedule?: string | null;
  status?: CourseStatus;
}
export interface CourseResponse {
  id: string;
  course_code: string;
  course_name: string;
  description: string | null;
  department_id: string | null;
  department_name: string | null;
  term_id: string;
  term_name: string;
  instructor_id: string | null;
  instructor_name: string | null;
  credits: number | null;
  max_enrollment: number | null;
  current_enrollment: number;
  location: string | null;
  schedule: string | null;
  status: CourseStatus;
  attendance_rate: number | null;
  sis_external_id: string | null;
  created_at: string;
  updated_at: string;
}
export interface CourseListResponse {
  items: CourseResponse[];
  meta: PaginationMeta;
}
export interface CourseListParams {
  search?: string;
  course_code?: string;
  department_id?: string;
  instructor_id?: string;
  term_id?: string;
  status?: CourseStatus;
  sort_by?: 'course_name' | 'course_code' | 'created_at' | 'start_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export const ENROLLMENT_STATUS_OPTIONS = ['enrolled', 'dropped', 'completed', 'waitlisted'] as const;
export type EnrollmentStatus = typeof ENROLLMENT_STATUS_OPTIONS[number];
export interface CourseRosterResponse {
  course: CourseResponse;
  students: {
    student: StudentResponse;
    enrollment_id: string;
    enrollment_status: EnrollmentStatus;
    enrolled_at: string;
  }[];
  total_students: number;
}
export const SESSION_TYPE_OPTIONS = ['regular', 'makeup', 'exam', 'special'] as const;
export type SessionType = typeof SESSION_TYPE_OPTIONS[number];
export const SESSION_STATUS_OPTIONS = ['scheduled', 'in_progress', 'completed', 'cancelled'] as const;
export type SessionStatus = typeof SESSION_STATUS_OPTIONS[number];
export interface ClassSessionCreateRequest {
  session_date: string;
  start_time: string;
  end_time: string;
  location?: string | null;
  notes?: string | null;
  session_type?: SessionType;
}
export interface ClassSessionUpdateRequest {
  session_date?: string;
  start_time?: string;
  end_time?: string;
  location?: string | null;
  notes?: string | null;
  session_type?: SessionType;
  status?: SessionStatus;
}
export interface ClassSessionResponse {
  id: string;
  course_id: string;
  course_code: string;
  course_name: string;
  session_date: string;
  start_time: string;
  end_time: string;
  location: string | null;
  notes: string | null;
  session_type: SessionType;
  status: SessionStatus;
  attendance_submitted: boolean;
  attendance_submitted_at: string | null;
  present_count: number;
  absent_count: number;
  total_students: number;
  created_at: string;
  updated_at: string;
}
export interface ClassSessionListResponse {
  items: ClassSessionResponse[];
  meta: PaginationMeta;
}
export interface EnrollmentCreateRequest {
  student_id: string;
  course_id: string;
}
export interface EnrollmentUpdateRequest {
  status?: EnrollmentStatus;
}
export interface EnrollmentResponse {
  id: string;
  student_id: string;
  student_name: string;
  student_id_number: string;
  course_id: string;
  course_code: string;
  course_name: string;
  status: EnrollmentStatus;
  enrolled_at: string;
  dropped_at: string | null;
  attendance_rate: number | null;
  created_at: string;
  updated_at: string;
}
export interface EnrollmentListResponse {
  items: EnrollmentResponse[];
  meta: PaginationMeta;
}
export interface EnrollmentListParams {
  student_id?: string;
  course_id?: string;
  term_id?: string;
  status?: EnrollmentStatus;
  sort_by?: 'enrolled_at' | 'student_name' | 'course_name';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface BulkEnrollmentRequest {
  course_id: string;
  student_ids: string[];
}
export interface BulkOperationResponse {
  operation_id: string;
  total_count: number;
  success_count: number;
  failure_count: number;
  errors: { index: number; entity_id: string; error_message: string }[];
  created_at: string;
}
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'excused', 'partial', 'not_marked'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export interface AttendanceMarkRequest {
  session_id: string;
  student_id: string;
  status: AttendanceStatus;
  notes?: string | null;
  arrival_time?: string | null;
  departure_time?: string | null;
}
export interface AttendanceUpdateRequest {
  status?: AttendanceStatus;
  notes?: string | null;
  modification_reason?: string;
  arrival_time?: string | null;
  departure_time?: string | null;
}
export interface AttendanceUndoRequest {
  reason: string;
}
export interface AttendanceRecordResponse {
  id: string;
  session_id: string;
  session_date: string;
  student_id: string;
  student_name: string;
  student_id_number: string;
  student_photo_url: string | null;
  course_id: string;
  course_code: string;
  course_name: string;
  status: AttendanceStatus;
  notes: string | null;
  arrival_time: string | null;
  departure_time: string | null;
  marked_by_id: string;
  marked_by_name: string;
  marked_at: string;
  can_undo: boolean;
  undo_deadline: string | null;
  is_offline_sync: boolean;
  modification_count: number;
  created_at: string;
  updated_at: string;
}
export interface AttendanceRecordListResponse {
  items: AttendanceRecordResponse[];
  meta: PaginationMeta;
}
export interface AttendanceListParams {
  student_id?: string;
  course_id?: string;
  session_id?: string;
  status?: AttendanceStatus;
  start_date?: string;
  end_date?: string;
  marked_by?: string;
  sort_by?: 'marked_at' | 'student_name' | 'session_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface SessionAttendanceResponse {
  session: ClassSessionResponse;
  attendance_records: AttendanceRecordResponse[];
  summary: {
    present: number;
    absent: number;
    late: number;
    excused: number;
    partial: number;
    not_marked: number;
    total: number;
    attendance_rate: number;
  };
}
export interface BulkAttendanceRequest {
  session_id: string;
  records: { student_id: string; status: AttendanceStatus; notes?: string | null }[];
}
export interface AttendanceSubmitRequest {
  session_id: string;
  confirm_unmarked_as_absent?: boolean;
}
export interface AttendanceSubmitResponse {
  session_id: string;
  submitted_at: string;
  summary: {
    present: number;
    absent: number;
    late: number;
    excused: number;
    partial: number;
    total: number;
  };
}
export const OFFLINE_SYNC_STATUS_OPTIONS = ['pending', 'syncing', 'synced', 'failed'] as const;
export type OfflineSyncStatus = typeof OFFLINE_SYNC_STATUS_OPTIONS[number];
export interface OfflineSyncRequest {
  device_id: string;
  records: {
    local_id: string;
    session_id: string;
    student_id: string;
    status: AttendanceStatus;
    notes?: string | null;
    marked_at: string;
  }[];
}
export interface OfflineSyncResponse {
  sync_id: string;
  synced_count: number;
  conflict_count: number;
  failed_count: number;
  results: {
    local_id: string;
    server_id: string | null;
    status: 'synced' | 'conflict' | 'failed';
    conflict_resolution: string | null;
    error_message: string | null;
  }[];
  synced_at: string;
}
export interface OfflineSyncListResponse {
  items: {
    id: string;
    device_id: string;
    local_id: string;
    session_id: string;
    student_id: string;
    status: OfflineSyncStatus;
    sync_attempts: number;
    last_error: string | null;
    created_at: string;
    updated_at: string;
  }[];
  meta: PaginationMeta;
}
export const SIS_INTEGRATION_STATUS_OPTIONS = ['active', 'inactive', 'error', 'syncing'] as const;
export type SisIntegrationStatus = typeof SIS_INTEGRATION_STATUS_OPTIONS[number];
export const SIS_SYNC_TYPE_OPTIONS = ['students', 'courses', 'enrollments', 'attendance_export'] as const;
export type SisSyncType = typeof SIS_SYNC_TYPE_OPTIONS[number];
export interface SisIntegrationCreateRequest {
  name: string;
  provider: string;
  api_base_url: string;
  api_key?: string | null;
  client_id?: string | null;
  client_secret?: string | null;
  sync_frequency_minutes?: number;
  enabled_sync_types?: SisSyncType[];
  field_mappings?: Record<string, string> | null;
}
export interface SisIntegrationUpdateRequest {
  name?: string;
  api_base_url?: string;
  api_key?: string | null;
  client_id?: string | null;
  client_secret?: string | null;
  sync_frequency_minutes?: number;
  enabled_sync_types?: SisSyncType[];
  field_mappings?: Record<string, string> | null;
  status?: SisIntegrationStatus;
}
export interface SisIntegrationResponse {
  id: string;
  name: string;
  provider: string;
  api_base_url: string;
  status: SisIntegrationStatus;
  sync_frequency_minutes: number;
  enabled_sync_types: string[];
  last_sync_at: string | null;
  last_sync_status: string | null;
  last_error_message: string | null;
  next_scheduled_sync: string | null;
  total_synced_students: number;
  total_synced_courses: number;
  created_at: string;
  updated_at: string;
}
export interface SisIntegrationListResponse {
  items: SisIntegrationResponse[];
  meta: PaginationMeta;
}
export const SIS_SYNC_JOB_TYPE_OPTIONS = ['full', 'incremental', 'students', 'courses', 'enrollments', 'attendance_export'] as const;
export type SisSyncJobType = typeof SIS_SYNC_JOB_TYPE_OPTIONS[number];
export const SIS_SYNC_JOB_STATUS_OPTIONS = ['pending', 'running', 'completed', 'failed', 'cancelled'] as const;
export type SisSyncJobStatus = typeof SIS_SYNC_JOB_STATUS_OPTIONS[number];
export interface SisSyncTriggerRequest {
  sync_type: SisSyncJobType;
}
export interface SisSyncJobResponse {
  id: string;
  integration_id: string;
  integration_name: string;
  sync_type: SisSyncJobType;
  status: SisSyncJobStatus;
  started_at: string | null;
  completed_at: string | null;
  records_processed: number;
  records_created: number;
  records_updated: number;
  records_failed: number;
  error_message: string | null;
  error_details: Record<string, unknown> | null;
  created_at: string;
}
export interface SisSyncJobListResponse {
  items: SisSyncJobResponse[];
  meta: PaginationMeta;
}
export interface SisConnectionTestResponse {
  success: boolean;
  message: string;
  response_time_ms: number;
  api_version: string | null;
  tested_at: string;
}
export const REPORT_TYPE_OPTIONS = ['attendance_summary', 'chronic_absenteeism', 'course_attendance', 'student_attendance', 'department_overview', 'at_risk_students'] as const;
export type ReportType = typeof REPORT_TYPE_OPTIONS[number];
export const REPORT_FORMAT_OPTIONS = ['pdf', 'csv', 'xlsx'] as const;
export type ReportFormat = typeof REPORT_FORMAT_OPTIONS[number];
export const REPORT_STATUS_OPTIONS = ['pending', 'generating', 'completed', 'failed'] as const;
export type ReportStatus = typeof REPORT_STATUS_OPTIONS[number];
export interface ReportGenerateRequest {
  report_type: ReportType;
  format: ReportFormat;
  start_date?: string;
  end_date?: string;
  term_id?: string | null;
  department_id?: string | null;
  course_id?: string | null;
  student_id?: string | null;
  include_charts?: boolean;
  anonymize_data?: boolean;
}
export interface ReportResponse {
  id: string;
  report_type: ReportType;
  format: ReportFormat;
  status: ReportStatus;
  file_name: string | null;
  file_size_bytes: number | null;
  parameters: Record<string, unknown>;
  generated_by_id: string;
  generated_by_name: string;
  error_message: string | null;
  created_at: string;
  completed_at: string | null;
  expires_at: string | null;
}
export interface ReportListResponse {
  items: ReportResponse[];
  meta: PaginationMeta;
}
export interface ReportDownloadResponse {
  download_url: string;
  expires_at: string;
  file_name: string;
  file_size_bytes: number;
}
export const REPORT_FREQUENCY_OPTIONS = ['daily', 'weekly', 'monthly'] as const;
export type ReportFrequency = typeof REPORT_FREQUENCY_OPTIONS[number];
export interface ReportScheduleCreateRequest {
  name: string;
  report_type: ReportType;
  frequency: ReportFrequency;
  format: ReportFormat;
  recipients: string[];
  schedule_time?: string;
  schedule_day_of_week?: number | null;
  schedule_day_of_month?: number | null;
  term_id?: string | null;
  department_id?: string | null;
  include_charts?: boolean;
}
export interface ReportScheduleUpdateRequest {
  name?: string;
  frequency?: ReportFrequency;
  format?: ReportFormat;
  recipients?: string[];
  schedule_time?: string;
  schedule_day_of_week?: number | null;
  schedule_day_of_month?: number | null;
  term_id?: string | null;
  department_id?: string | null;
  include_charts?: boolean;
  is_active?: boolean;
}
export interface ReportScheduleResponse {
  id: string;
  name: string;
  report_type: ReportType;
  frequency: ReportFrequency;
  format: ReportFormat;
  recipients: string[];
  schedule_time: string;
  schedule_day_of_week: number | null;
  schedule_day_of_month: number | null;
  term_id: string | null;
  department_id: string | null;
  include_charts: boolean;
  is_active: boolean;
  last_run_at: string | null;
  next_run_at: string | null;
  created_by_id: string;
  created_at: string;
  updated_at: string;
}
export interface ReportScheduleListResponse {
  items: ReportScheduleResponse[];
  meta: PaginationMeta;
}
export const DATE_RANGE_OPTIONS = ['today', 'this_week', 'this_month', 'this_term', 'custom'] as const;
export type DateRange = typeof DATE_RANGE_OPTIONS[number];
export const SYNC_STATUS_OPTIONS = ['success', 'partial', 'failed', 'none'] as const;
export type SyncStatus = typeof SYNC_STATUS_OPTIONS[number];
export interface DashboardOverviewResponse {
  total_students: number;
  total_courses: number;
  active_sessions_today: number;
  overall_attendance_rate: number;
  attendance_rate_trend: number;
  at_risk_students_count: number;
  chronic_absenteeism_rate: number;
  pending_attendance_submissions: number;
  recent_sync_status: SyncStatus;
  period_start: string;
  period_end: string;
}
export const GRANULARITY_OPTIONS = ['daily', 'weekly', 'monthly'] as const;
export type Granularity = typeof GRANULARITY_OPTIONS[number];
export interface AttendanceTrendResponse {
  data_points: {
    date: string;
    attendance_rate: number;
    present_count: number;
    absent_count: number;
    total_count: number;
  }[];
  average_rate: number;
  min_rate: number;
  max_rate: number;
  granularity: Granularity;
}
export interface AtRiskStudentListResponse {
  items: {
    student: StudentResponse;
    attendance_rate: number;
    absences_count: number;
    consecutive_absences: number;
    at_risk_since: string;
    courses_affected: {
      course_id: string;
      course_code: string;
      course_name: string;
      attendance_rate: number;
    }[];
  }[];
  meta: PaginationMeta;
  threshold_used: number;
}
export interface CourseAttendanceSummaryListResponse {
  items: {
    course_id: string;
    course_code: string;
    course_name: string;
    instructor_name: string | null;
    department_name: string | null;
    total_students: number;
    total_sessions: number;
    attendance_rate: number;
    at_risk_students: number;
  }[];
  meta: PaginationMeta;
}
export const NOTIFICATION_TYPE_OPTIONS = ['alert', 'info', 'warning', 'success'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export const NOTIFICATION_CATEGORY_OPTIONS = ['attendance', 'sync', 'report', 'system', 'chronic_absence'] as const;
export type NotificationCategory = typeof NOTIFICATION_CATEGORY_OPTIONS[number];
export interface NotificationResponse {
  id: string;
  type: NotificationType;
  category: NotificationCategory;
  title: string;
  message: string;
  is_read: boolean;
  read_at: string | null;
  action_url: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}
export interface NotificationListResponse {
  items: NotificationResponse[];
  meta: PaginationMeta;
  unread_count: number;
}
export const ALERT_RULE_TYPE_OPTIONS = ['chronic_absence', 'attendance_threshold', 'sync_failure', 'custom'] as const;
export type AlertRuleType = typeof ALERT_RULE_TYPE_OPTIONS[number];
export const NOTIFICATION_CHANNEL_OPTIONS = ['email', 'in_app', 'sms', 'webhook'] as const;
export type NotificationChannel = typeof NOTIFICATION_CHANNEL_OPTIONS[number];
export const RECIPIENT_ROLE_OPTIONS = ['faculty', 'administrator', 'system_admin'] as const;
export type RecipientRole = typeof RECIPIENT_ROLE_OPTIONS[number];
export interface AlertRuleCreateRequest {
  name: string;
  description?: string | null;
  type: AlertRuleType;
  threshold: number;
  threshold_period_days?: number;
  notification_channels: NotificationChannel[];
  recipient_roles?: RecipientRole[] | null;
  recipient_user_ids?: string[] | null;
  department_id?: string | null;
  course_id?: string | null;
}
export interface AlertRuleUpdateRequest {
  name?: string;
  description?: string | null;
  threshold?: number;
  threshold_period_days?: number;
  notification_channels?: NotificationChannel[];
  recipient_roles?: RecipientRole[] | null;
  recipient_user_ids?: string[] | null;
  is_active?: boolean;
}
export interface AlertRuleResponse {
  id: string;
  name: string;
  description: string | null;
  type: AlertRuleType;
  threshold: number;
  threshold_period_days: number;
  notification_channels: string[];
  recipient_roles: string[] | null;
  recipient_user_ids: string[] | null;
  department_id: string | null;
  course_id: string | null;
  is_active: boolean;
  last_triggered_at: string | null;
  trigger_count: number;
  created_by_id: string;
  created_at: string;
  updated_at: string;
}
export interface AlertRuleListResponse {
  items: AlertRuleResponse[];
  meta: PaginationMeta;
}
export const AUDIT_RESULT_OPTIONS = ['success', 'failure'] as const;
export type AuditResult = typeof AUDIT_RESULT_OPTIONS[number];
export interface AuditLogResponse {
  id: string;
  user_id: string | null;
  user_email: string | null;
  user_name: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  entity_name: string | null;
  result: AuditResult;
  ip_address: string | null;
  user_agent: string | null;
  request_path: string | null;
  request_method: string | null;
  changes: Record<string, unknown> | null;
  error_message: string | null;
  created_at: string;
}
export interface AuditLogListResponse {
  items: AuditLogResponse[];
  meta: PaginationMeta;
}
export interface SystemSettingsResponse {
  attendance_undo_window_minutes: number;
  chronic_absence_threshold_percent: number;
  session_timeout_minutes: number;
  default_timezone: string;
  photo_privacy_default: boolean;
  mfa_required_roles: string[];
  api_rate_limit_per_minute: number;
  data_retention_years: number;
  audit_log_retention_years: number;
  updated_at: string;
  updated_by_name: string;
}
export interface SystemSettingsUpdateRequest {
  attendance_undo_window_minutes?: number;
  chronic_absence_threshold_percent?: number;
  session_timeout_minutes?: number;
  default_timezone?: string;
  photo_privacy_default?: boolean;
  mfa_required_roles?: UserRole[];
  api_rate_limit_per_minute?: number;
}
export const THEME_OPTIONS = ['light', 'dark', 'system'] as const;
export type Theme = typeof THEME_OPTIONS[number];
export const TIME_FORMAT_OPTIONS = ['12h', '24h'] as const;
export type TimeFormat = typeof TIME_FORMAT_OPTIONS[number];
export const COURSE_VIEW_OPTIONS = ['list', 'grid', 'calendar'] as const;
export type CourseView = typeof COURSE_VIEW_OPTIONS[number];
export interface UserPreferencesResponse {
  user_id: string;
  theme: Theme;
  language: string;
  timezone: string;
  date_format: string;
  time_format: TimeFormat;
  notifications_enabled: boolean;
  email_notifications: boolean;
  sms_notifications: boolean;
  default_course_view: CourseView;
  rows_per_page: number;
  updated_at: string;
}
export interface UserPreferencesUpdateRequest {
  theme?: Theme;
  language?: string;
  timezone?: string;
  date_format?: string;
  time_format?: TimeFormat;
  notifications_enabled?: boolean;
  email_notifications?: boolean;
  sms_notifications?: boolean;
  default_course_view?: CourseView;
  rows_per_page?: number;
}