export const STUDENT_STATUS_OPTIONS = ['active', 'inactive', 'transferred', 'graduated'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'leave'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export const RELATIONSHIP_OPTIONS = ['parent', 'guardian', 'grandparent', 'sibling', 'aunt_uncle', 'other'] as const;
export type Relationship = typeof RELATIONSHIP_OPTIONS[number];
export const BLOOD_TYPE_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'unknown'] as const;
export type BloodType = typeof BLOOD_TYPE_OPTIONS[number];
export const NOTIFICATION_TYPE_OPTIONS = ['absence', 'chronic_absenteeism', 'escalation', 'report', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export const NOTIFICATION_STATUS_OPTIONS = ['pending', 'sent', 'delivered', 'failed'] as const;
export type NotificationStatus = typeof NOTIFICATION_STATUS_OPTIONS[number];
export const CHANNEL_OPTIONS = ['email', 'sms'] as const;
export type Channel = typeof CHANNEL_OPTIONS[number];
export const TEMPLATE_TYPE_OPTIONS = ['absence', 'chronic_absenteeism', 'escalation', 'report'] as const;
export type TemplateType = typeof TEMPLATE_TYPE_OPTIONS[number];
export const REPORT_TYPE_OPTIONS = ['attendance_daily', 'attendance_weekly', 'attendance_monthly', 'chronic_absenteeism', 'student_directory', 'emergency_contacts'] as const;
export type ReportType = typeof REPORT_TYPE_OPTIONS[number];
export const REPORT_FORMAT_OPTIONS = ['pdf', 'excel', 'csv'] as const;
export type ReportFormat = typeof REPORT_FORMAT_OPTIONS[number];
export const REPORT_STATUS_OPTIONS = ['pending', 'generating', 'completed', 'failed'] as const;
export type ReportStatus = typeof REPORT_STATUS_OPTIONS[number];
export const SCHEDULE_OPTIONS = ['daily', 'weekly', 'monthly'] as const;
export type Schedule = typeof SCHEDULE_OPTIONS[number];
export const WORKFLOW_TYPE_OPTIONS = ['absence_notification', 'chronic_absenteeism_escalation', 'report_generation'] as const;
export type WorkflowType = typeof WORKFLOW_TYPE_OPTIONS[number];
export const TASK_TYPE_OPTIONS = ['follow_up', 'parent_contact', 'counselor_referral', 'admin_review', 'other'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'cancelled'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const USER_ROLE_OPTIONS = ['admin', 'administrator', 'office_staff', 'teacher', 'parent'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];
export const AUDIT_ACTION_OPTIONS = ['create', 'update', 'delete', 'view', 'export'] as const;
export type AuditAction = typeof AUDIT_ACTION_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['student', 'attendance', 'user', 'notification', 'workflow', 'report'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export const WIDGET_TYPE_OPTIONS = ['attendance_overview', 'chronic_absentees', 'attendance_trends', 'grade_comparison', 'recent_activity', 'pending_tasks', 'quick_actions'] as const;
export type WidgetType = typeof WIDGET_TYPE_OPTIONS[number];
export const WIDGET_SIZE_OPTIONS = ['small', 'medium', 'large'] as const;
export type WidgetSize = typeof WIDGET_SIZE_OPTIONS[number];
export const ESCALATION_STATUS_OPTIONS = ['none', 'notified', 'escalated'] as const;
export type EscalationStatus = typeof ESCALATION_STATUS_OPTIONS[number];
export const TREND_PERIOD_OPTIONS = ['week', 'month', 'quarter', 'year'] as const;
export type TrendPeriod = typeof TREND_PERIOD_OPTIONS[number];
export const SCHEDULED_REPORT_TYPE_OPTIONS = ['attendance_daily', 'attendance_weekly', 'attendance_monthly', 'chronic_absenteeism'] as const;
export type ScheduledReportType = typeof SCHEDULED_REPORT_TYPE_OPTIONS[number];
export interface StudentResponse {
  id: string;
  student_id_number: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  full_name: string;
  date_of_birth: string;
  gender: Gender;
  grade_id: string;
  grade_name: string;
  section_id: string;
  section_name: string;
  enrollment_date: string | null;
  status: StudentStatus;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  country: string | null;
  email: string | null;
  phone: string | null;
  photo_url: string | null;
  attendance_percentage: number;
  is_chronic_absentee: boolean;
  created_at: string;
  updated_at: string;
}
export interface StudentCreate {
  student_id_number: string;
  first_name: string;
  middle_name?: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  grade_id: string;
  section_id: string;
  enrollment_date?: string;
  status?: StudentStatus;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  country?: string;
  email?: string;
  phone?: string;
  photo_url?: string;
}
export interface StudentUpdate {
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  date_of_birth?: string;
  gender?: Gender;
  grade_id?: string;
  section_id?: string;
  status?: StudentStatus;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  country?: string;
  email?: string;
  phone?: string;
  photo_url?: string;
}
export interface StudentListParams {
  search?: string;
  grade_level?: string;
  section?: string;
  status?: StudentStatus;
  chronic_absentee?: boolean;
  sort_by?: 'last_name' | 'first_name' | 'student_id' | 'grade_level' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface StudentListResponse {
  items: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface EmergencyContactResponse {
  id: string;
  student_id: string;
  name: string;
  relationship: Relationship;
  phone_primary: string;
  phone_secondary: string | null;
  email: string | null;
  is_primary: boolean;
  can_pickup: boolean;
  priority: number;
  created_at: string;
  updated_at: string;
}
export interface EmergencyContactCreate {
  name: string;
  relationship: Relationship;
  phone_primary: string;
  phone_secondary?: string;
  email?: string;
  is_primary?: boolean;
  can_pickup?: boolean;
  priority?: number;
}
export interface EmergencyContactUpdate {
  name?: string;
  relationship?: Relationship;
  phone_primary?: string;
  phone_secondary?: string;
  email?: string;
  is_primary?: boolean;
  can_pickup?: boolean;
  priority?: number;
}
export interface MedicalInfoResponse {
  id: string;
  student_id: string;
  blood_type: string | null;
  allergies: string | null;
  medications: string | null;
  medical_conditions: string | null;
  dietary_restrictions: string | null;
  emergency_medical_consent: boolean;
  insurance_provider: string | null;
  insurance_policy_number: string | null;
  physician_name: string | null;
  physician_phone: string | null;
  updated_at: string;
}
export interface MedicalInfoUpdate {
  blood_type?: BloodType;
  allergies?: string;
  medications?: string;
  medical_conditions?: string;
  dietary_restrictions?: string;
  emergency_medical_consent?: boolean;
  insurance_provider?: string;
  insurance_policy_number?: string;
  physician_name?: string;
  physician_phone?: string;
}
export interface AttendanceRecordResponse {
  id: string;
  student_id: string;
  student_name: string;
  student_id_number: string;
  date: string;
  status: AttendanceStatus;
  arrival_time: string | null;
  departure_time: string | null;
  notes: string | null;
  marked_by: string;
  marked_by_name: string;
  is_corrected: boolean;
  correction_reason: string | null;
  created_at: string;
  updated_at: string;
}
export interface AttendanceCreate {
  student_id: string;
  date: string;
  status: AttendanceStatus;
  arrival_time?: string;
  departure_time?: string;
  notes?: string;
}
export interface AttendanceCorrection {
  status: AttendanceStatus;
  arrival_time?: string;
  departure_time?: string;
  notes?: string;
  correction_reason: string;
}
export interface AttendanceListParams {
  date?: string;
  grade_level?: string;
  section?: string;
  status?: AttendanceStatus;
  page?: number;
  page_size?: number;
}
export interface AttendanceListResponse {
  items: AttendanceRecordResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface AttendanceSummary {
  total_days: number;
  present_days: number;
  absent_days: number;
  late_days: number;
  leave_days: number;
  attendance_percentage: number;
}
export interface StudentAttendanceEntry {
  student_id: string;
  student_id_number: string;
  student_name: string;
  attendance_id: string | null;
  status: AttendanceStatus | 'unmarked';
  notes: string | null;
}
export interface ClassAttendanceResponse {
  date: string;
  grade_level: string;
  section: string;
  total_students: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  leave_count: number;
  unmarked_count: number;
  students: StudentAttendanceEntry[];
}
export interface DashboardStats {
  date: string;
  total_students: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  leave_count: number;
  unmarked_count: number;
  attendance_rate: number;
  chronic_absentee_count: number;
  pending_notifications: number;
  pending_tasks: number;
  attendance_by_grade: { grade_name: string; attendance_rate: number; student_count: number }[];
}
export interface ChronicAbsenteeResponse {
  student_id: string;
  student_id_number: string;
  student_name: string;
  grade_name: string;
  section_name: string;
  absence_percentage: number;
  absent_days: number;
  total_days: number;
  escalation_status: EscalationStatus;
  last_notification_date: string | null;
}
export interface ChronicAbsenteesParams {
  threshold?: number;
  grade_level?: string;
  page?: number;
  page_size?: number;
}
export interface ChronicAbsenteesResponse {
  items: ChronicAbsenteeResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface AttendanceTrendPoint {
  date: string;
  attendance_rate: number;
  present_count: number;
  absent_count: number;
}
export interface AttendanceTrendsResponse {
  period: string;
  data_points: AttendanceTrendPoint[];
}
export interface DashboardWidgetResponse {
  id: string;
  widget_type: WidgetType;
  title: string;
  position: number;
  size: WidgetSize;
  is_visible: boolean;
  config: Record<string, unknown>;
}
export interface DashboardWidgetUpdate {
  widget_type: WidgetType;
  position?: number;
  size?: WidgetSize;
  is_visible?: boolean;
  config?: Record<string, unknown>;
}
export interface NotificationResponse {
  id: string;
  type: NotificationType;
  recipient_id: string;
  recipient_name: string;
  recipient_contact: string;
  student_id: string | null;
  student_name: string | null;
  channel: Channel;
  status: NotificationStatus;
  subject: string;
  message: string;
  sent_at: string | null;
  delivered_at: string | null;
  failure_reason: string | null;
  retry_count: number;
  created_at: string;
}
export interface NotificationCreate {
  type: NotificationType;
  recipient_id: string;
  student_id?: string;
  channel: Channel;
  template_id: string;
  custom_message?: string;
}
export interface NotificationListParams {
  type?: NotificationType;
  status?: NotificationStatus;
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}
export interface NotificationListResponse {
  items: NotificationResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface NotificationTemplateResponse {
  id: string;
  name: string;
  type: TemplateType;
  channel: Channel;
  language: string;
  subject: string;
  body: string;
  is_default: boolean;
  variables: string[];
  created_at: string;
  updated_at: string;
}
export interface NotificationTemplateCreate {
  name: string;
  type: TemplateType;
  channel: Channel;
  language: string;
  subject: string;
  body: string;
  is_default?: boolean;
}
export interface NotificationTemplateUpdate {
  name?: string;
  subject?: string;
  body?: string;
  is_default?: boolean;
}
export interface ReportResponse {
  id: string;
  type: ReportType;
  name: string;
  format: ReportFormat;
  status: ReportStatus;
  parameters: Record<string, unknown>;
  file_url: string | null;
  file_size: number | null;
  generated_by: string;
  generated_by_name: string;
  error_message: string | null;
  created_at: string;
  completed_at: string | null;
}
export interface ReportCreate {
  type: ReportType;
  format: ReportFormat;
  parameters: {
    start_date?: string;
    end_date?: string;
    grade_id?: string;
    section_id?: string;
    include_inactive?: boolean;
  };
}
export interface ReportListParams {
  type?: ReportType;
  status?: ReportStatus;
  page?: number;
  page_size?: number;
}
export interface ReportListResponse {
  items: ReportResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface ScheduledReportResponse {
  id: string;
  name: string;
  report_type: ScheduledReportType;
  format: ReportFormat;
  schedule: Schedule;
  schedule_time: string;
  schedule_day: number | null;
  parameters: Record<string, unknown>;
  recipients: string[];
  is_active: boolean;
  last_run_at: string | null;
  next_run_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ScheduledReportCreate {
  name: string;
  report_type: ScheduledReportType;
  format: ReportFormat;
  schedule: Schedule;
  schedule_time?: string;
  schedule_day?: number;
  parameters?: Record<string, unknown>;
  recipients: string[];
  is_active?: boolean;
}
export interface ScheduledReportUpdate {
  name?: string;
  format?: ReportFormat;
  schedule?: Schedule;
  schedule_time?: string;
  schedule_day?: number;
  parameters?: Record<string, unknown>;
  recipients?: string[];
  is_active?: boolean;
}
export interface WorkflowResponse {
  id: string;
  name: string;
  description: string | null;
  type: WorkflowType;
  trigger_conditions: Record<string, unknown>;
  actions: Record<string, unknown>[];
  is_active: boolean;
  execution_count: number;
  last_executed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface WorkflowCreate {
  name: string;
  description?: string;
  type: WorkflowType;
  trigger_conditions: Record<string, unknown>;
  actions: Record<string, unknown>[];
  is_active?: boolean;
}
export interface WorkflowUpdate {
  name?: string;
  description?: string;
  trigger_conditions?: Record<string, unknown>;
  actions?: Record<string, unknown>[];
  is_active?: boolean;
}
export interface TaskResponse {
  id: string;
  title: string;
  description: string | null;
  type: TaskType;
  priority: TaskPriority;
  status: TaskStatus;
  student_id: string | null;
  student_name: string | null;
  assigned_to: string | null;
  assigned_to_name: string | null;
  created_by: string;
  created_by_name: string;
  due_date: string | null;
  is_overdue: boolean;
  resolution_notes: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface TaskCreate {
  title: string;
  description?: string;
  type: TaskType;
  priority?: TaskPriority;
  student_id?: string;
  assigned_to?: string;
  due_date?: string;
}
export interface TaskUpdate {
  title?: string;
  description?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
  assigned_to?: string;
  due_date?: string;
  resolution_notes?: string;
}
export interface TaskListParams {
  status?: TaskStatus;
  priority?: TaskPriority;
  assigned_to?: string;
  student_id?: string;
  page?: number;
  page_size?: number;
}
export interface TaskListResponse {
  items: TaskResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface GradeResponse {
  id: string;
  name: string;
  description: string | null;
  display_order: number;
  student_count: number;
  section_count: number;
  created_at: string;
}
export interface GradeCreate {
  name: string;
  description?: string;
  display_order: number;
}
export interface GradeUpdate {
  name?: string;
  description?: string;
  display_order?: number;
}
export interface SectionResponse {
  id: string;
  name: string;
  grade_id: string;
  grade_name: string;
  teacher_id: string | null;
  teacher_name: string | null;
  capacity: number | null;
  student_count: number;
  created_at: string;
}
export interface SectionCreate {
  name: string;
  grade_id: string;
  teacher_id?: string;
  capacity?: number;
}
export interface SectionUpdate {
  name?: string;
  teacher_id?: string;
  capacity?: number;
}
export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: UserRole;
  phone: string | null;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface UserCreate {
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  phone?: string;
  is_active?: boolean;
}
export interface UserUpdate {
  first_name?: string;
  last_name?: string;
  role?: UserRole;
  phone?: string;
  is_active?: boolean;
}
export interface UserListParams {
  role?: UserRole;
  is_active?: boolean;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface UserListResponse {
  items: UserResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface AuditLogResponse {
  id: string;
  entity_type: string;
  entity_id: string;
  action: AuditAction;
  user_id: string;
  user_name: string;
  user_role: string;
  changes: Record<string, unknown>;
  ip_address: string;
  user_agent: string;
  created_at: string;
}
export interface AuditLogListParams {
  entity_type?: EntityType;
  action?: AuditAction;
  user_id?: string;
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}
export interface AuditLogListResponse {
  items: AuditLogResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface SettingsResponse {
  school_name: string;
  school_address: string;
  school_phone: string;
  school_email: string;
  timezone: string;
  date_format: string;
  time_format: string;
  academic_year_id: string;
  chronic_absence_threshold: number;
  escalation_threshold: number;
  notification_sla_minutes: number;
  session_timeout_minutes: number;
  mfa_enabled: boolean;
  default_language: string;
  supported_languages: string[];
}
export interface SettingsUpdate {
  school_name?: string;
  school_address?: string;
  school_phone?: string;
  school_email?: string;
  timezone?: string;
  date_format?: string;
  time_format?: string;
  academic_year_id?: string;
  chronic_absence_threshold?: number;
  escalation_threshold?: number;
  notification_sla_minutes?: number;
  session_timeout_minutes?: number;
  mfa_enabled?: boolean;
  default_language?: string;
}
export interface AcademicYearResponse {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
  total_school_days: number;
  created_at: string;
}
export interface AcademicYearCreate {
  name: string;
  start_date: string;
  end_date: string;
  is_current?: boolean;
}
export interface AcademicYearUpdate {
  name?: string;
  start_date?: string;
  end_date?: string;
  is_current?: boolean;
}
export interface DuplicateGroup {
  group_id: string;
  match_score: number;
  match_reason: string;
  students: StudentResponse[];
}
export interface DuplicatesResponse {
  items: DuplicateGroup[];
  total: number;
  page: number;
  page_size: number;
}
export interface BulkImportResponse {
  imported_count: number;
  skipped_count: number;
  error_count: number;
  errors: { row: number; message: string }[];
}
export interface BulkAttendanceRequest {
  date: string;
  records: { student_id: string; status: AttendanceStatus; notes?: string }[];
}
export interface BulkAttendanceResponse {
  success_count: number;
  error_count: number;
  errors: { student_id: string; message: string }[];
}
export interface StudentAttendanceParams {
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}
export interface StudentAttendanceResponse {
  items: AttendanceRecordResponse[];
  summary: AttendanceSummary;
  total: number;
  page: number;
  page_size: number;
}