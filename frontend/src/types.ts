export const TENANT_STATUS_OPTIONS = ['active', 'inactive', 'suspended'] as const;
export type TenantStatus = typeof TENANT_STATUS_OPTIONS[number];
export const USER_ROLE_OPTIONS = ['director', 'coordinator', 'instructor', 'student', 'admin'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];
export const USER_STATUS_OPTIONS = ['active', 'inactive', 'pending'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];
export const STUDENT_STATUS_OPTIONS = ['active', 'graduated', 'withdrawn', 'suspended', 'on_leave'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const GENDER_OPTIONS = ['male', 'female', 'other', 'prefer_not_to_say'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['transcript', 'id_card', 'certificate', 'photo', 'medical', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const PROGRAM_STATUS_OPTIONS = ['active', 'inactive', 'archived'] as const;
export type ProgramStatus = typeof PROGRAM_STATUS_OPTIONS[number];
export const COHORT_STATUS_OPTIONS = ['upcoming', 'active', 'completed'] as const;
export type CohortStatus = typeof COHORT_STATUS_OPTIONS[number];
export const COURSE_STATUS_OPTIONS = ['scheduled', 'in_progress', 'completed', 'cancelled'] as const;
export type CourseStatus = typeof COURSE_STATUS_OPTIONS[number];
export const SESSION_STATUS_OPTIONS = ['scheduled', 'in_progress', 'completed', 'cancelled'] as const;
export type SessionStatus = typeof SESSION_STATUS_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'excused'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export const CHECK_IN_METHOD_OPTIONS = ['biometric', 'qr_code', 'manual'] as const;
export type CheckInMethod = typeof CHECK_IN_METHOD_OPTIONS[number];
export const LEAVE_TYPE_OPTIONS = ['sick', 'personal', 'academic', 'emergency', 'other'] as const;
export type LeaveType = typeof LEAVE_TYPE_OPTIONS[number];
export const LEAVE_STATUS_OPTIONS = ['pending', 'approved', 'rejected', 'cancelled'] as const;
export type LeaveStatus = typeof LEAVE_STATUS_OPTIONS[number];
export const DEVICE_TYPE_OPTIONS = ['fingerprint', 'facial', 'card_reader'] as const;
export type DeviceType = typeof DEVICE_TYPE_OPTIONS[number];
export const DEVICE_STATUS_OPTIONS = ['online', 'offline', 'maintenance'] as const;
export type DeviceStatus = typeof DEVICE_STATUS_OPTIONS[number];
export const LOCATION_TYPE_OPTIONS = ['building', 'room', 'lab', 'auditorium'] as const;
export type LocationType = typeof LOCATION_TYPE_OPTIONS[number];
export const REPORT_TYPE_OPTIONS = ['attendance_summary', 'student_performance', 'course_analytics', 'exception_summary', 'custom'] as const;
export type ReportType = typeof REPORT_TYPE_OPTIONS[number];
export const REPORT_STATUS_OPTIONS = ['pending', 'generating', 'completed', 'failed'] as const;
export type ReportStatus = typeof REPORT_STATUS_OPTIONS[number];
export const OUTPUT_FORMAT_OPTIONS = ['pdf', 'csv', 'xlsx'] as const;
export type OutputFormat = typeof OUTPUT_FORMAT_OPTIONS[number];
export const AUDIT_ACTION_OPTIONS = ['create', 'read', 'update', 'delete', 'login', 'logout'] as const;
export type AuditAction = typeof AUDIT_ACTION_OPTIONS[number];
export const NOTIFICATION_TYPE_OPTIONS = ['attendance_alert', 'leave_approval', 'report_ready', 'system', 'reminder'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export const WIDGET_TYPE_OPTIONS = ['attendance_chart', 'student_stats', 'course_summary', 'leave_requests', 'recent_activity', 'alerts', 'calendar'] as const;
export type WidgetType = typeof WIDGET_TYPE_OPTIONS[number];
export interface TenantResponse {
  id: string;
  name: string;
  code: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  logo_url: string | null;
  timezone: string;
  status: TenantStatus;
  created_at: string;
  updated_at: string;
}
export interface TenantCreate {
  name: string;
  code: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  logo_url?: string;
  timezone?: string;
  status?: TenantStatus;
}
export interface TenantUpdate {
  name?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  logo_url?: string;
  timezone?: string;
  status?: TenantStatus;
}
export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  phone: string | null;
  role: UserRole;
  tenant_id: string;
  tenant_name: string;
  avatar_url: string | null;
  status: UserStatus;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface UserCreate {
  email: string;
  first_name: string;
  last_name: string;
  phone?: string;
  role: UserRole;
  tenant_id: string;
  avatar_url?: string;
  status?: UserStatus;
}
export interface UserUpdate {
  first_name?: string;
  last_name?: string;
  phone?: string;
  role?: UserRole;
  avatar_url?: string;
  status?: UserStatus;
}
export interface StudentResponse {
  id: string;
  student_number: string;
  user_id: string;
  user: UserResponse;
  program_id: string;
  program_name: string;
  cohort_id: string | null;
  cohort_name: string | null;
  enrollment_date: string;
  expected_graduation_date: string | null;
  date_of_birth: string | null;
  gender: string | null;
  nationality: string | null;
  national_id: string | null;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  medical_notes: string | null;
  status: StudentStatus;
  attendance_rate: number | null;
  tenant_id: string;
  created_at: string;
  updated_at: string;
}
export interface StudentCreate {
  user_id: string;
  program_id: string;
  cohort_id?: string;
  enrollment_date: string;
  expected_graduation_date?: string;
  date_of_birth?: string;
  gender?: Gender;
  nationality?: string;
  national_id?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  medical_notes?: string;
  status?: StudentStatus;
}
export interface StudentUpdate {
  program_id?: string;
  cohort_id?: string;
  expected_graduation_date?: string;
  date_of_birth?: string;
  gender?: Gender;
  nationality?: string;
  national_id?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  medical_notes?: string;
  status?: StudentStatus;
}
export interface DocumentResponse {
  id: string;
  student_id: string;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  file_size: number | null;
  mime_type: string | null;
  description: string | null;
  uploaded_by: string;
  created_at: string;
}
export interface DocumentCreate {
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  file_size?: number;
  mime_type?: string;
  description?: string;
}
export interface ProgramResponse {
  id: string;
  name: string;
  code: string;
  description: string | null;
  duration_months: number | null;
  total_credits: number | null;
  tenant_id: string;
  status: ProgramStatus;
  student_count: number;
  created_at: string;
  updated_at: string;
}
export interface ProgramCreate {
  name: string;
  code: string;
  description?: string;
  duration_months?: number;
  total_credits?: number;
  tenant_id: string;
  status?: ProgramStatus;
}
export interface ProgramUpdate {
  name?: string;
  description?: string;
  duration_months?: number;
  total_credits?: number;
  status?: ProgramStatus;
}
export interface CohortResponse {
  id: string;
  name: string;
  program_id: string;
  program_name: string;
  start_date: string;
  end_date: string;
  max_capacity: number | null;
  current_enrollment: number;
  description: string | null;
  status: CohortStatus;
  tenant_id: string;
  created_at: string;
  updated_at: string;
}
export interface CohortCreate {
  name: string;
  program_id: string;
  start_date: string;
  end_date: string;
  max_capacity?: number;
  description?: string;
  status?: CohortStatus;
}
export interface CohortUpdate {
  name?: string;
  start_date?: string;
  end_date?: string;
  max_capacity?: number;
  description?: string;
  status?: CohortStatus;
}
export interface CourseResponse {
  id: string;
  name: string;
  code: string;
  program_id: string;
  program_name: string;
  instructor_id: string | null;
  instructor_name: string | null;
  description: string | null;
  credits: number | null;
  start_date: string | null;
  end_date: string | null;
  status: CourseStatus;
  session_count: number;
  enrolled_count: number;
  tenant_id: string;
  created_at: string;
  updated_at: string;
}
export interface CourseCreate {
  name: string;
  code: string;
  program_id: string;
  instructor_id?: string;
  description?: string;
  credits?: number;
  start_date?: string;
  end_date?: string;
  status?: CourseStatus;
}
export interface CourseUpdate {
  name?: string;
  instructor_id?: string;
  description?: string;
  credits?: number;
  start_date?: string;
  end_date?: string;
  status?: CourseStatus;
}
export interface SessionResponse {
  id: string;
  course_id: string;
  course_name: string;
  session_date: string;
  start_time: string;
  end_time: string;
  location_id: string | null;
  location_name: string | null;
  instructor_id: string | null;
  instructor_name: string | null;
  title: string | null;
  description: string | null;
  status: SessionStatus;
  attendance_count: number;
  expected_count: number;
  attendance_rate: number | null;
  tenant_id: string;
  created_at: string;
  updated_at: string;
}
export interface SessionCreate {
  course_id: string;
  session_date: string;
  start_time: string;
  end_time: string;
  location_id?: string;
  instructor_id?: string;
  title?: string;
  description?: string;
  status?: SessionStatus;
}
export interface SessionUpdate {
  session_date?: string;
  start_time?: string;
  end_time?: string;
  location_id?: string;
  instructor_id?: string;
  title?: string;
  description?: string;
  status?: SessionStatus;
}
export interface AttendanceResponse {
  id: string;
  student_id: string;
  student_name: string;
  student_number: string;
  session_id: string;
  session_date: string;
  course_name: string;
  status: AttendanceStatus;
  check_in_method: CheckInMethod;
  check_in_time: string | null;
  check_out_time: string | null;
  notes: string | null;
  recorded_by: string | null;
  tenant_id: string;
  created_at: string;
  updated_at: string;
}
export interface AttendanceCreate {
  student_id: string;
  session_id: string;
  status: AttendanceStatus;
  check_in_method?: CheckInMethod;
  check_in_time?: string;
  check_out_time?: string;
  notes?: string;
}
export interface AttendanceUpdate {
  status?: AttendanceStatus;
  check_out_time?: string;
  notes?: string;
}
export interface LeaveRequestResponse {
  id: string;
  request_number: string;
  student_id: string;
  student_name: string;
  student_number: string;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  total_days: number;
  reason: string;
  supporting_document_url: string | null;
  status: LeaveStatus;
  reviewed_by: string | null;
  reviewer_name: string | null;
  reviewed_at: string | null;
  approver_notes: string | null;
  rejection_reason: string | null;
  tenant_id: string;
  created_at: string;
  updated_at: string;
}
export interface LeaveRequestCreate {
  student_id: string;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  reason: string;
  supporting_document_url?: string;
}
export interface LeaveRequestUpdate {
  leave_type?: LeaveType;
  start_date?: string;
  end_date?: string;
  reason?: string;
  supporting_document_url?: string;
}
export interface BiometricDeviceResponse {
  id: string;
  name: string;
  device_serial: string;
  device_type: DeviceType;
  location_id: string;
  location_name: string;
  ip_address: string | null;
  firmware_version: string | null;
  status: DeviceStatus;
  last_heartbeat: string | null;
  tenant_id: string;
  created_at: string;
  updated_at: string;
}
export interface BiometricDeviceCreate {
  name: string;
  device_serial: string;
  device_type: DeviceType;
  location_id: string;
  tenant_id: string;
  ip_address?: string;
  firmware_version?: string;
  status?: DeviceStatus;
}
export interface BiometricDeviceUpdate {
  name?: string;
  location_id?: string;
  ip_address?: string;
  firmware_version?: string;
  status?: DeviceStatus;
}
export interface LocationResponse {
  id: string;
  name: string;
  code: string | null;
  location_type: LocationType;
  parent_location_id: string | null;
  parent_location_name: string | null;
  capacity: number | null;
  floor: string | null;
  building: string | null;
  address: string | null;
  device_count: number;
  tenant_id: string;
  created_at: string;
  updated_at: string;
}
export interface LocationCreate {
  name: string;
  code?: string;
  location_type: LocationType;
  parent_location_id?: string;
  capacity?: number;
  floor?: string;
  building?: string;
  address?: string;
  tenant_id: string;
}
export interface LocationUpdate {
  name?: string;
  code?: string;
  location_type?: LocationType;
  parent_location_id?: string;
  capacity?: number;
  floor?: string;
  building?: string;
  address?: string;
}
export interface DashboardOverview {
  total_students: number;
  active_students: number;
  total_courses: number;
  active_courses: number;
  today_sessions: number;
  today_attendance_rate: number;
  pending_leave_requests: number;
  devices_online: number;
  devices_offline: number;
  weekly_attendance_summary: Array<{
    day: string;
    present: number;
    absent: number;
    late: number;
  }>;
  recent_alerts: Array<{
    id: string;
    type: string;
    message: string;
    timestamp: string;
  }>;
}
export interface DashboardWidgetResponse {
  id: string;
  user_id: string;
  widget_type: string;
  title: string;
  position_x: number;
  position_y: number;
  width: number;
  height: number;
  config: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}
export interface DashboardWidgetCreate {
  user_id: string;
  widget_type: WidgetType;
  title: string;
  position_x?: number;
  position_y?: number;
  width?: number;
  height?: number;
  config?: Record<string, unknown>;
}
export interface DashboardWidgetUpdate {
  title?: string;
  position_x?: number;
  position_y?: number;
  width?: number;
  height?: number;
  config?: Record<string, unknown>;
}
export interface ReportResponse {
  id: string;
  report_number: string;
  report_type: ReportType;
  title: string;
  description: string | null;
  parameters: Record<string, unknown>;
  output_format: string;
  status: ReportStatus;
  file_url: string | null;
  file_size: number | null;
  error_message: string | null;
  generated_by: string;
  generated_at: string | null;
  tenant_id: string;
  created_at: string;
  updated_at: string;
}
export interface ReportCreate {
  report_type: ReportType;
  title: string;
  description?: string;
  tenant_id: string;
  parameters?: {
    date_from?: string;
    date_to?: string;
    program_id?: string;
    cohort_id?: string;
    course_id?: string;
    student_id?: string;
  };
  output_format?: OutputFormat;
}
export interface ReportScheduleResponse {
  id: string;
  name: string;
  report_type: string;
  schedule_cron: string;
  parameters: Record<string, unknown>;
  output_format: string;
  recipients: string[];
  is_active: boolean;
  last_run_at: string | null;
  next_run_at: string | null;
  tenant_id: string;
  created_at: string;
  updated_at: string;
}
export interface ReportScheduleCreate {
  name: string;
  report_type: ReportType;
  schedule_cron: string;
  tenant_id: string;
  parameters?: Record<string, unknown>;
  output_format?: OutputFormat;
  recipients?: string[];
  is_active?: boolean;
}
export interface ReportScheduleUpdate {
  name?: string;
  schedule_cron?: string;
  parameters?: Record<string, unknown>;
  output_format?: OutputFormat;
  recipients?: string[];
  is_active?: boolean;
}
export interface AuditLogResponse {
  id: string;
  user_id: string | null;
  user_name: string | null;
  action: AuditAction;
  entity_type: string;
  entity_id: string | null;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  tenant_id: string;
  created_at: string;
}
export interface NotificationResponse {
  id: string;
  user_id: string;
  notification_type: NotificationType;
  title: string;
  message: string;
  data: Record<string, unknown> | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}
export interface SystemSettingsResponse {
  id: string;
  tenant_id: string;
  late_threshold_minutes: number;
  absence_alert_threshold: number;
  qr_code_expiry_minutes: number;
  allow_manual_attendance: boolean;
  require_location_verification: boolean;
  default_session_duration_minutes: number;
  attendance_reminder_enabled: boolean;
  attendance_reminder_minutes_before: number;
  created_at: string;
  updated_at: string;
}
export interface SystemSettingsUpdate {
  tenant_id?: string;
  late_threshold_minutes?: number;
  absence_alert_threshold?: number;
  qr_code_expiry_minutes?: number;
  allow_manual_attendance?: boolean;
  require_location_verification?: boolean;
  default_session_duration_minutes?: number;
  attendance_reminder_enabled?: boolean;
  attendance_reminder_minutes_before?: number;
}
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TenantListParams {
  search?: string;
  status?: TenantStatus;
  page?: number;
  page_size?: number;
}
export interface UserListParams {
  search?: string;
  role?: UserRole;
  status?: UserStatus;
  tenant_id?: string;
  page?: number;
  page_size?: number;
}
export interface StudentListParams {
  search?: string;
  program_id?: string;
  cohort_id?: string;
  status?: StudentStatus;
  enrollment_year?: number;
  tenant_id?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ProgramListParams {
  search?: string;
  status?: ProgramStatus;
  tenant_id?: string;
  page?: number;
  page_size?: number;
}
export interface CohortListParams {
  search?: string;
  program_id?: string;
  status?: CohortStatus;
  tenant_id?: string;
  page?: number;
  page_size?: number;
}
export interface CourseListParams {
  search?: string;
  program_id?: string;
  instructor_id?: string;
  status?: CourseStatus;
  tenant_id?: string;
  page?: number;
  page_size?: number;
}
export interface SessionListParams {
  course_id?: string;
  instructor_id?: string;
  date_from?: string;
  date_to?: string;
  status?: SessionStatus;
  tenant_id?: string;
  page?: number;
  page_size?: number;
}
export interface AttendanceListParams {
  student_id?: string;
  session_id?: string;
  course_id?: string;
  status?: AttendanceStatus;
  check_in_method?: CheckInMethod;
  date_from?: string;
  date_to?: string;
  tenant_id?: string;
  page?: number;
  page_size?: number;
}
export interface LeaveRequestListParams {
  student_id?: string;
  status?: LeaveStatus;
  leave_type?: LeaveType;
  date_from?: string;
  date_to?: string;
  tenant_id?: string;
  page?: number;
  page_size?: number;
}
export interface BiometricDeviceListParams {
  search?: string;
  status?: DeviceStatus;
  location_id?: string;
  tenant_id?: string;
  page?: number;
  page_size?: number;
}
export interface LocationListParams {
  search?: string;
  location_type?: LocationType;
  tenant_id?: string;
  page?: number;
  page_size?: number;
}
export interface ReportListParams {
  report_type?: ReportType;
  status?: ReportStatus;
  tenant_id?: string;
  page?: number;
  page_size?: number;
}
export interface ReportScheduleListParams {
  is_active?: boolean;
  tenant_id?: string;
  page?: number;
  page_size?: number;
}
export interface AuditLogListParams {
  user_id?: string;
  entity_type?: string;
  entity_id?: string;
  action?: AuditAction;
  date_from?: string;
  date_to?: string;
  tenant_id?: string;
  page?: number;
  page_size?: number;
}
export interface NotificationListParams {
  user_id?: string;
  is_read?: boolean;
  notification_type?: NotificationType;
  page?: number;
  page_size?: number;
}