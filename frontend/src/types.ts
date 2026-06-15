export const USER_ROLE_OPTIONS = ['faculty', 'administrator', 'department_head', 'student', 'system_admin'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];
export const USER_STATUS_OPTIONS = ['active', 'inactive', 'suspended'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];
export const ENROLLMENT_STATUS_OPTIONS = ['enrolled', 'withdrawn', 'graduated', 'suspended', 'on_leave'] as const;
export type EnrollmentStatus = typeof ENROLLMENT_STATUS_OPTIONS[number];
export const COURSE_STATUS_OPTIONS = ['active', 'inactive', 'completed', 'cancelled'] as const;
export type CourseStatus = typeof COURSE_STATUS_OPTIONS[number];
export const ENROLLMENT_RECORD_STATUS_OPTIONS = ['active', 'dropped', 'completed', 'withdrawn'] as const;
export type EnrollmentRecordStatus = typeof ENROLLMENT_RECORD_STATUS_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'tardy', 'excused'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export const SESSION_STATUS_OPTIONS = ['open', 'submitted', 'finalized'] as const;
export type SessionStatus = typeof SESSION_STATUS_OPTIONS[number];
export const SIS_STATUS_OPTIONS = ['active', 'inactive', 'error', 'pending'] as const;
export type SISStatus = typeof SIS_STATUS_OPTIONS[number];
export const SYNC_FREQUENCY_OPTIONS = ['realtime', 'hourly', 'daily', 'weekly'] as const;
export type SyncFrequency = typeof SYNC_FREQUENCY_OPTIONS[number];
export const SYNC_TYPE_OPTIONS = ['full', 'incremental', 'students', 'courses', 'enrollments', 'attendance_export'] as const;
export type SyncType = typeof SYNC_TYPE_OPTIONS[number];
export const JOB_STATUS_OPTIONS = ['pending', 'running', 'completed', 'failed'] as const;
export type JobStatus = typeof JOB_STATUS_OPTIONS[number];
export const AUDIT_ACTION_OPTIONS = ['create', 'read', 'update', 'delete', 'login', 'logout', 'export', 'sync'] as const;
export type AuditAction = typeof AUDIT_ACTION_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['user', 'student', 'course', 'enrollment', 'attendance_record', 'attendance_session', 'sis_integration', 'notification', 'report'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export const NOTIFICATION_TYPE_OPTIONS = ['alert', 'reminder', 'info', 'warning'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export const NOTIFICATION_CHANNEL_OPTIONS = ['email', 'sms', 'in_app', 'push'] as const;
export type NotificationChannel = typeof NOTIFICATION_CHANNEL_OPTIONS[number];
export const REPORT_TYPE_OPTIONS = ['attendance_daily', 'attendance_weekly', 'attendance_monthly', 'chronic_absenteeism', 'department_analytics', 'student_transcript', 'reconciliation'] as const;
export type ReportType = typeof REPORT_TYPE_OPTIONS[number];
export const REPORT_STATUS_OPTIONS = ['pending', 'generating', 'completed', 'failed'] as const;
export type ReportStatus = typeof REPORT_STATUS_OPTIONS[number];
export const FILE_FORMAT_OPTIONS = ['pdf', 'csv', 'xlsx'] as const;
export type FileFormat = typeof FILE_FORMAT_OPTIONS[number];
export const ALERT_TYPE_OPTIONS = ['chronic_absenteeism', 'consecutive_absences', 'low_attendance_rate', 'custom'] as const;
export type AlertType = typeof ALERT_TYPE_OPTIONS[number];
export const THRESHOLD_UNIT_OPTIONS = ['percentage', 'count', 'days'] as const;
export type ThresholdUnit = typeof THRESHOLD_UNIT_OPTIONS[number];
export const RISK_LEVEL_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type RiskLevel = typeof RISK_LEVEL_OPTIONS[number];
export const GRANULARITY_OPTIONS = ['daily', 'weekly', 'monthly'] as const;
export type Granularity = typeof GRANULARITY_OPTIONS[number];
export const SYNC_RESULT_OPTIONS = ['success', 'partial', 'failed'] as const;
export type SyncResult = typeof SYNC_RESULT_OPTIONS[number];
export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  status: UserStatus;
  department_id: string | null;
  phone: string | null;
  mfa_enabled: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface UserCreate {
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  status?: UserStatus;
  department_id?: string | null;
  phone?: string | null;
  mfa_enabled?: boolean;
}
export interface UserUpdate {
  first_name?: string;
  last_name?: string;
  role?: UserRole;
  status?: UserStatus;
  department_id?: string | null;
  phone?: string | null;
  mfa_enabled?: boolean;
}
export interface UserListResponse {
  items: User[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface UserListParams {
  search?: string;
  role?: UserRole;
  status?: UserStatus;
  sort_by?: 'last_name' | 'email' | 'created_at' | 'last_login_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface Student {
  id: string;
  user_id: string;
  student_id_number: string;
  first_name: string;
  last_name: string;
  email: string;
  date_of_birth: string | null;
  grade_level: string | null;
  department_id: string | null;
  enrollment_status: EnrollmentStatus;
  enrollment_date: string;
  photo_url: string | null;
  photo_privacy_enabled: boolean;
  sis_id: string | null;
  last_sis_sync_at: string | null;
  is_at_risk: boolean;
  attendance_rate: number | null;
  created_at: string;
  updated_at: string;
}
export interface StudentCreate {
  user_id: string;
  student_id_number: string;
  first_name: string;
  last_name: string;
  email: string;
  date_of_birth?: string | null;
  grade_level?: string | null;
  department_id?: string | null;
  enrollment_status: EnrollmentStatus;
  enrollment_date: string;
  photo_url?: string | null;
  photo_privacy_enabled?: boolean;
  sis_id?: string | null;
}
export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  date_of_birth?: string | null;
  grade_level?: string | null;
  department_id?: string | null;
  enrollment_status?: EnrollmentStatus;
  photo_url?: string | null;
  photo_privacy_enabled?: boolean;
}
export interface StudentListResponse {
  items: Student[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface StudentListParams {
  search?: string;
  enrollment_status?: EnrollmentStatus;
  grade_level?: string;
  department_id?: string;
  is_at_risk?: boolean;
  sort_by?: 'last_name' | 'student_id_number' | 'enrollment_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AttendanceSummary {
  student_id: string;
  total_sessions: number;
  present_count: number;
  absent_count: number;
  tardy_count: number;
  excused_count: number;
  attendance_rate: number;
  start_date: string;
  end_date: string;
}
export interface Department {
  id: string;
  name: string;
  code: string;
  description: string | null;
  head_user_id: string | null;
  is_active: boolean;
  student_count: number;
  course_count: number;
  created_at: string;
  updated_at: string;
}
export interface DepartmentCreate {
  name: string;
  code: string;
  description?: string | null;
  head_user_id?: string | null;
  is_active?: boolean;
}
export interface DepartmentUpdate {
  name?: string;
  code?: string;
  description?: string | null;
  head_user_id?: string | null;
  is_active?: boolean;
}
export interface DepartmentListResponse {
  items: Department[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DepartmentListParams {
  search?: string;
  is_active?: boolean;
  sort_by?: 'name' | 'code' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DepartmentAnalytics {
  department_id: string;
  department_name: string;
  total_students: number;
  total_courses: number;
  total_faculty: number;
  average_attendance_rate: number;
  at_risk_student_count: number;
  chronic_absenteeism_rate: number;
  period_start: string;
  period_end: string;
}
export interface Course {
  id: string;
  course_code: string;
  name: string;
  description: string | null;
  department_id: string;
  faculty_id: string;
  term: string;
  start_date: string;
  end_date: string;
  schedule: string | null;
  location: string | null;
  max_enrollment: number | null;
  current_enrollment: number;
  status: CourseStatus;
  attendance_policy: string | null;
  sis_id: string | null;
  created_at: string;
  updated_at: string;
}
export interface CourseCreate {
  course_code: string;
  name: string;
  description?: string | null;
  department_id: string;
  faculty_id: string;
  term: string;
  start_date: string;
  end_date: string;
  schedule?: string | null;
  location?: string | null;
  max_enrollment?: number | null;
  status?: CourseStatus;
  attendance_policy?: string | null;
  sis_id?: string | null;
}
export interface CourseUpdate {
  name?: string;
  description?: string | null;
  faculty_id?: string;
  schedule?: string | null;
  location?: string | null;
  max_enrollment?: number | null;
  status?: CourseStatus;
  attendance_policy?: string | null;
}
export interface CourseListResponse {
  items: Course[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface CourseListParams {
  search?: string;
  department_id?: string;
  faculty_id?: string;
  term?: string;
  status?: CourseStatus;
  sort_by?: 'name' | 'course_code' | 'start_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface RosterStudent {
  student_id: string;
  student_id_number: string;
  first_name: string;
  last_name: string;
  email: string;
  photo_url: string | null;
  enrollment_status: EnrollmentRecordStatus;
  attendance_rate: number | null;
}
export interface CourseRoster {
  course_id: string;
  course_name: string;
  total_students: number;
  students: RosterStudent[];
}
export interface Enrollment {
  id: string;
  student_id: string;
  course_id: string;
  status: EnrollmentRecordStatus;
  enrollment_date: string;
  drop_date: string | null;
  grade: string | null;
  notes: string | null;
  sis_id: string | null;
  created_at: string;
  updated_at: string;
}
export interface EnrollmentCreate {
  student_id: string;
  course_id: string;
  status?: EnrollmentRecordStatus;
  enrollment_date: string;
  notes?: string | null;
  sis_id?: string | null;
}
export interface EnrollmentUpdate {
  status?: EnrollmentRecordStatus;
  drop_date?: string | null;
  grade?: string | null;
  notes?: string | null;
}
export interface EnrollmentListResponse {
  items: Enrollment[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface EnrollmentListParams {
  student_id?: string;
  course_id?: string;
  status?: EnrollmentRecordStatus;
  term?: string;
  sort_by?: 'enrollment_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AttendanceRecord {
  id: string;
  session_id: string;
  student_id: string;
  course_id: string;
  attendance_date: string;
  status: AttendanceStatus;
  marked_at: string;
  marked_by_id: string;
  notes: string | null;
  is_synced_to_sis: boolean;
  previous_status: AttendanceStatus | null;
  can_undo: boolean;
  created_at: string;
  updated_at: string;
}
export interface AttendanceRecordCreate {
  session_id: string;
  student_id: string;
  course_id: string;
  attendance_date: string;
  status: AttendanceStatus;
  marked_by_id: string;
  notes?: string | null;
}
export interface AttendanceRecordUpdate {
  status?: AttendanceStatus;
  notes?: string | null;
}
export interface AttendanceRecordListResponse {
  items: AttendanceRecord[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AttendanceRecordListParams {
  course_id?: string;
  student_id?: string;
  status?: AttendanceStatus;
  date?: string;
  start_date?: string;
  end_date?: string;
  marked_by_id?: string;
  sort_by?: 'attendance_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface BulkAttendanceRecord {
  student_id: string;
  status: AttendanceStatus;
  notes?: string | null;
}
export interface BulkAttendanceCreate {
  session_id: string;
  course_id: string;
  attendance_date: string;
  marked_by_id: string;
  records: BulkAttendanceRecord[];
}
export interface BulkAttendanceUpdate {
  session_id: string;
  status: AttendanceStatus;
  student_ids?: string[] | null;
}
export interface BulkAttendanceError {
  student_id: string;
  error: string;
}
export interface BulkAttendanceResponse {
  success_count: number;
  failure_count: number;
  records: AttendanceRecord[];
  errors: BulkAttendanceError[];
}
export interface AttendanceSession {
  id: string;
  course_id: string;
  faculty_id: string;
  session_date: string;
  start_time: string | null;
  end_time: string | null;
  status: SessionStatus;
  total_students: number;
  present_count: number;
  absent_count: number;
  tardy_count: number;
  excused_count: number;
  notes: string | null;
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface AttendanceSessionCreate {
  course_id: string;
  faculty_id: string;
  session_date: string;
  start_time?: string | null;
  end_time?: string | null;
  notes?: string | null;
}
export interface AttendanceSessionUpdate {
  start_time?: string | null;
  end_time?: string | null;
  notes?: string | null;
}
export interface AttendanceSessionListResponse {
  items: AttendanceSession[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AttendanceSessionListParams {
  course_id?: string;
  faculty_id?: string;
  status?: SessionStatus;
  date?: string;
  sort_by?: 'session_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface SISIntegration {
  id: string;
  name: string;
  provider: string;
  api_base_url: string;
  status: SISStatus;
  sync_frequency: SyncFrequency;
  last_sync_at: string | null;
  last_sync_status: SyncResult | null;
  sync_students: boolean;
  sync_courses: boolean;
  sync_enrollments: boolean;
  export_attendance: boolean;
  webhook_enabled: boolean;
  webhook_url: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}
export interface SISIntegrationCreate {
  name: string;
  provider: string;
  api_base_url: string;
  api_key?: string;
  api_secret?: string;
  sync_frequency?: SyncFrequency;
  sync_students?: boolean;
  sync_courses?: boolean;
  sync_enrollments?: boolean;
  export_attendance?: boolean;
  webhook_enabled?: boolean;
  webhook_url?: string | null;
}
export interface SISIntegrationUpdate {
  name?: string;
  api_base_url?: string;
  api_key?: string;
  api_secret?: string;
  status?: SISStatus;
  sync_frequency?: SyncFrequency;
  sync_students?: boolean;
  sync_courses?: boolean;
  sync_enrollments?: boolean;
  export_attendance?: boolean;
  webhook_enabled?: boolean;
  webhook_url?: string | null;
}
export interface SISIntegrationListResponse {
  items: SISIntegration[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface SISIntegrationListParams {
  status?: SISStatus;
  provider?: string;
  page?: number;
  page_size?: number;
}
export interface SISSyncRequest {
  sync_type: SyncType;
  force?: boolean;
}
export interface SISSyncJob {
  id: string;
  integration_id: string;
  sync_type: SyncType;
  status: JobStatus;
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
export interface SISSyncJobListResponse {
  items: SISSyncJob[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface SISSyncJobListParams {
  integration_id?: string;
  status?: JobStatus;
  sync_type?: SyncType;
  sort_by?: 'started_at' | 'completed_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AuditLog {
  id: string;
  user_id: string | null;
  user_email: string | null;
  action: AuditAction;
  entity_type: EntityType;
  entity_id: string | null;
  description: string;
  ip_address: string | null;
  user_agent: string | null;
  changes: Record<string, unknown> | null;
  created_at: string;
}
export interface AuditLogListResponse {
  items: AuditLog[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AuditLogListParams {
  user_id?: string;
  entity_type?: EntityType;
  entity_id?: string;
  action?: AuditAction;
  start_date?: string;
  end_date?: string;
  sort_by?: 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  channel: NotificationChannel;
  title: string;
  message: string;
  is_read: boolean;
  read_at: string | null;
  sent_at: string | null;
  entity_type: string | null;
  entity_id: string | null;
  action_url: string | null;
  created_at: string;
}
export interface NotificationCreate {
  user_id: string;
  type: NotificationType;
  channel: NotificationChannel;
  title: string;
  message: string;
  entity_type?: string | null;
  entity_id?: string | null;
  action_url?: string | null;
}
export interface NotificationListResponse {
  items: Notification[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
  unread_count: number;
}
export interface NotificationListParams {
  user_id?: string;
  type?: NotificationType;
  channel?: NotificationChannel;
  is_read?: boolean;
  sort_by?: 'created_at' | 'sent_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface Report {
  id: string;
  type: ReportType;
  name: string;
  description: string | null;
  status: ReportStatus;
  generated_by_id: string;
  parameters: Record<string, unknown> | null;
  file_url: string | null;
  file_size_bytes: number | null;
  file_format: FileFormat | null;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}
export interface ReportCreate {
  type: ReportType;
  name: string;
  description?: string | null;
  generated_by_id: string;
  parameters?: Record<string, unknown> | null;
  file_format?: FileFormat;
}
export interface ReportListResponse {
  items: Report[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ReportListParams {
  type?: ReportType;
  status?: ReportStatus;
  generated_by_id?: string;
  start_date?: string;
  end_date?: string;
  sort_by?: 'created_at' | 'completed_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ReportDownload {
  download_url: string;
  expires_at: string;
}
export interface DashboardStats {
  total_students: number;
  total_courses: number;
  total_faculty: number;
  today_attendance_rate: number;
  week_attendance_rate: number;
  at_risk_students: number;
  chronic_absenteeism_count: number;
  pending_sessions: number;
  active_courses: number;
  last_updated_at: string;
}
export interface DashboardStatsParams {
  department_id?: string;
  date?: string;
}
export interface TrendDataPoint {
  date: string;
  attendance_rate: number;
  present_count: number;
  absent_count: number;
  tardy_count: number;
  excused_count: number;
  total_sessions: number;
}
export interface AttendanceTrends {
  period_start: string;
  period_end: string;
  granularity: Granularity;
  data_points: TrendDataPoint[];
}
export interface AttendanceTrendsParams {
  department_id?: string;
  course_id?: string;
  start_date: string;
  end_date: string;
  granularity?: Granularity;
}
export interface AtRiskStudent {
  student_id: string;
  student_id_number: string;
  first_name: string;
  last_name: string;
  email: string;
  department_name: string | null;
  attendance_rate: number;
  total_absences: number;
  consecutive_absences: number;
  risk_level: RiskLevel;
  last_attendance_date: string | null;
}
export interface AtRiskStudentListResponse {
  items: AtRiskStudent[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AtRiskStudentListParams {
  department_id?: string;
  course_id?: string;
  threshold_percentage?: number;
  page?: number;
  page_size?: number;
}
export interface AlertRule {
  id: string;
  name: string;
  description: string | null;
  type: AlertType;
  is_active: boolean;
  threshold_value: number;
  threshold_unit: ThresholdUnit;
  notification_channels: NotificationChannel[];
  notify_roles: UserRole[];
  created_by_id: string;
  created_at: string;
  updated_at: string;
}
export interface AlertRuleCreate {
  name: string;
  description?: string | null;
  type: AlertType;
  is_active?: boolean;
  threshold_value: number;
  threshold_unit: ThresholdUnit;
  notification_channels?: NotificationChannel[];
  notify_roles?: UserRole[];
  created_by_id: string;
}
export interface AlertRuleUpdate {
  name?: string;
  description?: string | null;
  is_active?: boolean;
  threshold_value?: number;
  threshold_unit?: ThresholdUnit;
  notification_channels?: NotificationChannel[];
  notify_roles?: UserRole[];
}
export interface AlertRuleListResponse {
  items: AlertRule[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AlertRuleListParams {
  is_active?: boolean;
  type?: AlertType;
  page?: number;
  page_size?: number;
}
export interface SystemSettings {
  id: string;
  institution_name: string;
  timezone: string;
  academic_year: string;
  current_term: string;
  undo_window_minutes: number;
  session_timeout_minutes: number;
  chronic_absence_threshold_percentage: number;
  at_risk_threshold_percentage: number;
  photo_privacy_default: boolean;
  enable_offline_mode: boolean;
  dashboard_refresh_seconds: number;
  data_retention_years: number;
  audit_log_retention_years: number;
  updated_at: string;
  updated_by_id: string | null;
}
export interface SystemSettingsUpdate {
  institution_name?: string;
  timezone?: string;
  academic_year?: string;
  current_term?: string;
  undo_window_minutes?: number;
  session_timeout_minutes?: number;
  chronic_absence_threshold_percentage?: number;
  at_risk_threshold_percentage?: number;
  photo_privacy_default?: boolean;
  enable_offline_mode?: boolean;
  dashboard_refresh_seconds?: number;
  data_retention_years?: number;
  audit_log_retention_years?: number;
}
export interface MarkAllReadRequest {
  user_id: string;
}
export interface MarkAllReadResponse {
  updated_count: number;
}