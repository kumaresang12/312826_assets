export const STUDENT_STATUS_OPTIONS = ['active', 'inactive', 'transferred', 'graduated'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const BLOOD_TYPE_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'unknown'] as const;
export type BloodType = typeof BLOOD_TYPE_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'excused'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export const RELATIONSHIP_OPTIONS = ['parent', 'guardian', 'grandparent', 'sibling', 'aunt_uncle', 'other'] as const;
export type Relationship = typeof RELATIONSHIP_OPTIONS[number];
export const USER_ROLE_OPTIONS = ['admin', 'administrator', 'office_staff', 'teacher', 'parent'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];
export const USER_STATUS_OPTIONS = ['active', 'inactive', 'suspended'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];
export const NOTIFICATION_TYPE_OPTIONS = ['absence', 'chronic_absenteeism', 'system', 'report'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export const NOTIFICATION_STATUS_OPTIONS = ['pending', 'sent', 'failed', 'read'] as const;
export type NotificationStatus = typeof NOTIFICATION_STATUS_OPTIONS[number];
export const RECIPIENT_TYPE_OPTIONS = ['email', 'sms', 'both'] as const;
export type RecipientType = typeof RECIPIENT_TYPE_OPTIONS[number];
export const REPORT_TYPE_OPTIONS = ['daily_attendance', 'weekly_attendance', 'monthly_attendance', 'student_directory', 'emergency_contacts', 'chronic_absenteeism'] as const;
export type ReportType = typeof REPORT_TYPE_OPTIONS[number];
export const REPORT_FORMAT_OPTIONS = ['pdf', 'excel', 'csv'] as const;
export type ReportFormat = typeof REPORT_FORMAT_OPTIONS[number];
export const REPORT_STATUS_OPTIONS = ['pending', 'generating', 'completed', 'failed'] as const;
export type ReportStatus = typeof REPORT_STATUS_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['student', 'attendance', 'class', 'user', 'notification', 'report'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export const AUDIT_ACTION_OPTIONS = ['create', 'update', 'delete', 'merge', 'export'] as const;
export type AuditAction = typeof AUDIT_ACTION_OPTIONS[number];
export const EXPORT_FORMAT_OPTIONS = ['csv', 'excel', 'pdf'] as const;
export type ExportFormat = typeof EXPORT_FORMAT_OPTIONS[number];
export const TREND_PERIOD_OPTIONS = ['week', 'month', 'quarter', 'year'] as const;
export type TrendPeriod = typeof TREND_PERIOD_OPTIONS[number];
export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];
export interface StudentResponse {
  id: string;
  student_id_number: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  full_name: string;
  date_of_birth: string;
  age: number;
  gender: Gender;
  grade_level: string;
  section: string;
  class_id: string | null;
  class_name: string | null;
  email: string | null;
  phone: string | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  country: string | null;
  medical_conditions: string | null;
  allergies: string | null;
  medications: string | null;
  blood_type: string | null;
  notes: string | null;
  status: StudentStatus;
  attendance_percentage: number;
  is_chronic_absentee: boolean;
  emergency_contacts_count: number;
  created_at: string;
  updated_at: string;
}
export interface StudentCreate {
  student_id_number?: string;
  first_name: string;
  middle_name?: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  grade_level: string;
  section: string;
  class_id?: string;
  email?: string;
  phone?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  country?: string;
  medical_conditions?: string;
  allergies?: string;
  medications?: string;
  blood_type?: BloodType;
  notes?: string;
  status?: StudentStatus;
}
export interface StudentUpdate {
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  date_of_birth?: string;
  gender?: Gender;
  grade_level?: string;
  section?: string;
  class_id?: string;
  email?: string;
  phone?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  country?: string;
  medical_conditions?: string;
  allergies?: string;
  medications?: string;
  blood_type?: BloodType;
  notes?: string;
  status?: StudentStatus;
}
export interface StudentListParams {
  search?: string;
  grade_level?: string;
  section?: string;
  status?: StudentStatus;
  chronic_absenteeism?: boolean;
  sort_by?: string;
  order?: SortOrder;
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
export interface DuplicateGroup {
  match_score: number;
  match_reason: string;
  students: StudentResponse[];
}
export interface DuplicateListResponse {
  items: DuplicateGroup[];
  total: number;
  page: number;
  page_size: number;
}
export interface MergeStudentsRequest {
  primary_student_id: string;
  merge_student_ids: string[];
}
export interface BulkImportResult {
  imported_count: number;
  skipped_count: number;
  error_count: number;
  errors: { row: number; message: string }[];
}
export interface EmergencyContactResponse {
  id: string;
  student_id: string;
  student_name: string;
  name: string;
  relationship: Relationship;
  phone_primary: string;
  phone_secondary: string | null;
  email: string | null;
  address: string | null;
  is_primary: boolean;
  can_pickup: boolean;
  priority_order: number;
  created_at: string;
  updated_at: string;
}
export interface EmergencyContactCreate {
  student_id: string;
  name: string;
  relationship: Relationship;
  phone_primary: string;
  phone_secondary?: string;
  email?: string;
  address?: string;
  is_primary?: boolean;
  can_pickup?: boolean;
  priority_order?: number;
}
export interface EmergencyContactUpdate {
  name?: string;
  relationship?: Relationship;
  phone_primary?: string;
  phone_secondary?: string;
  email?: string;
  address?: string;
  is_primary?: boolean;
  can_pickup?: boolean;
  priority_order?: number;
}
export interface EmergencyContactListParams {
  student_id?: string;
  page?: number;
  page_size?: number;
}
export interface EmergencyContactListResponse {
  items: EmergencyContactResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface ClassResponse {
  id: string;
  name: string;
  grade_level: string;
  section: string | null;
  academic_year: string;
  teacher_id: string | null;
  teacher_name: string | null;
  room_number: string | null;
  capacity: number | null;
  student_count: number;
  description: string | null;
  attendance_rate_today: number | null;
  created_at: string;
  updated_at: string;
}
export interface ClassCreate {
  name: string;
  grade_level: string;
  section?: string;
  academic_year: string;
  teacher_id?: string;
  room_number?: string;
  capacity?: number;
  description?: string;
}
export interface ClassUpdate {
  name?: string;
  grade_level?: string;
  section?: string;
  academic_year?: string;
  teacher_id?: string;
  room_number?: string;
  capacity?: number;
  description?: string;
}
export interface ClassListParams {
  search?: string;
  grade_level?: string;
  academic_year?: string;
  teacher_id?: string;
  sort_by?: string;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}
export interface ClassListResponse {
  items: ClassResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface ClassStudentsParams {
  page?: number;
  page_size?: number;
}
export interface AttendanceRecordResponse {
  id: string;
  student_id: string;
  student_name: string;
  student_id_number: string;
  class_id: string;
  class_name: string;
  date: string;
  status: AttendanceStatus;
  check_in_time: string | null;
  check_out_time: string | null;
  notes: string | null;
  marked_by_user_id: string;
  marked_by_user_name: string;
  correction_count: number;
  last_correction_reason: string | null;
  created_at: string;
  updated_at: string;
}
export interface AttendanceRecordCreate {
  student_id: string;
  class_id: string;
  date: string;
  status: AttendanceStatus;
  check_in_time?: string;
  check_out_time?: string;
  notes?: string;
}
export interface AttendanceRecordUpdate {
  status?: AttendanceStatus;
  check_in_time?: string;
  check_out_time?: string;
  notes?: string;
  correction_reason: string;
}
export interface AttendanceListParams {
  student_id?: string;
  class_id?: string;
  date?: string;
  start_date?: string;
  end_date?: string;
  status?: AttendanceStatus;
  sort_by?: string;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}
export interface AttendanceListResponse {
  items: AttendanceRecordResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface BulkAttendanceRecord {
  student_id: string;
  status: AttendanceStatus;
  notes?: string;
}
export interface BulkAttendanceRequest {
  class_id: string;
  date: string;
  records: BulkAttendanceRecord[];
}
export interface BulkAttendanceResponse {
  created_count: number;
  updated_count: number;
  records: AttendanceRecordResponse[];
}
export interface AttendanceSummary {
  student_id: string;
  student_name: string;
  period_start: string;
  period_end: string;
  total_days: number;
  present_days: number;
  absent_days: number;
  late_days: number;
  excused_days: number;
  attendance_percentage: number;
  is_chronic_absentee: boolean;
}
export interface DashboardStats {
  date: string;
  total_students: number;
  total_classes: number;
  present_today: number;
  absent_today: number;
  late_today: number;
  excused_today: number;
  attendance_rate_today: number;
  attendance_rate_week: number;
  attendance_rate_month: number;
  chronic_absentees_count: number;
  pending_notifications: number;
  classes_attendance: {
    class_id: string;
    class_name: string;
    attendance_rate: number;
    present_count: number;
    absent_count: number;
  }[];
}
export interface AttendanceTrendDataPoint {
  date: string;
  attendance_rate: number;
  present_count: number;
  absent_count: number;
  late_count: number;
}
export interface AttendanceTrendsResponse {
  period: string;
  data_points: AttendanceTrendDataPoint[];
}
export interface ChronicAbsenteeismAlert {
  student_id: string;
  student_name: string;
  student_id_number: string;
  grade_level: string;
  class_name: string;
  absence_rate: number;
  absent_days: number;
  total_days: number;
  last_absence_date: string;
  primary_contact_name: string | null;
  primary_contact_phone: string | null;
}
export interface ChronicAbsenteeismParams {
  threshold?: number;
  class_id?: string;
  page?: number;
  page_size?: number;
}
export interface ChronicAbsenteeismResponse {
  items: ChronicAbsenteeismAlert[];
  total: number;
  page: number;
  page_size: number;
}
export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: UserRole;
  phone: string | null;
  status: UserStatus;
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
  status?: UserStatus;
}
export interface UserUpdate {
  first_name?: string;
  last_name?: string;
  role?: UserRole;
  phone?: string;
  status?: UserStatus;
}
export interface UserListParams {
  search?: string;
  role?: UserRole;
  status?: UserStatus;
  sort_by?: string;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}
export interface UserListResponse {
  items: UserResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface NotificationResponse {
  id: string;
  type: NotificationType;
  student_id: string | null;
  student_name: string | null;
  recipient_type: RecipientType;
  recipient_email: string | null;
  recipient_phone: string | null;
  subject: string;
  message: string;
  status: NotificationStatus;
  sent_at: string | null;
  error_message: string | null;
  retry_count: number;
  created_at: string;
  updated_at: string;
}
export interface NotificationCreate {
  type: NotificationType;
  student_id?: string;
  recipient_type: RecipientType;
  recipient_email?: string;
  recipient_phone?: string;
  subject: string;
  message: string;
}
export interface NotificationUpdate {
  status?: NotificationStatus;
}
export interface NotificationListParams {
  type?: NotificationType;
  status?: NotificationStatus;
  student_id?: string;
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
export interface ReportResponse {
  id: string;
  type: ReportType;
  format: ReportFormat;
  status: ReportStatus;
  file_name: string | null;
  file_size: number | null;
  parameters: Record<string, unknown>;
  generated_by_user_id: string;
  generated_by_user_name: string;
  error_message: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ReportCreate {
  type: ReportType;
  format: ReportFormat;
  class_id?: string;
  grade_level?: string;
  start_date?: string;
  end_date?: string;
  include_inactive?: boolean;
}
export interface ReportListParams {
  type?: ReportType;
  status?: ReportStatus;
  start_date?: string;
  end_date?: string;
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
  type: ReportType;
  format: ReportFormat;
  schedule_cron: string;
  schedule_description: string;
  recipients: string[];
  class_id: string | null;
  grade_level: string | null;
  is_active: boolean;
  last_run_at: string | null;
  next_run_at: string | null;
  run_count: number;
  created_at: string;
  updated_at: string;
}
export interface ScheduledReportCreate {
  name: string;
  type: ReportType;
  format: ReportFormat;
  schedule_cron: string;
  recipients: string[];
  class_id?: string;
  grade_level?: string;
  is_active?: boolean;
}
export interface ScheduledReportUpdate {
  name?: string;
  type?: ReportType;
  format?: ReportFormat;
  schedule_cron?: string;
  recipients?: string[];
  class_id?: string;
  grade_level?: string;
  is_active?: boolean;
}
export interface ScheduledReportListParams {
  type?: ReportType;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface ScheduledReportListResponse {
  items: ScheduledReportResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface AuditLogResponse {
  id: string;
  entity_type: EntityType;
  entity_id: string;
  action: AuditAction;
  user_id: string;
  user_name: string;
  changes: Record<string, unknown>;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}
export interface AuditLogListParams {
  entity_type?: EntityType;
  entity_id?: string;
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
  academic_year: string;
  attendance_cutoff_time: string;
  late_threshold_minutes: number;
  chronic_absenteeism_threshold: number;
  auto_notification_enabled: boolean;
  notification_delay_minutes: number;
  sms_enabled: boolean;
  email_enabled: boolean;
  updated_at: string;
}
export interface SettingsUpdate {
  school_name?: string;
  school_address?: string;
  school_phone?: string;
  school_email?: string;
  timezone?: string;
  academic_year?: string;
  attendance_cutoff_time?: string;
  late_threshold_minutes?: number;
  chronic_absenteeism_threshold?: number;
  auto_notification_enabled?: boolean;
  notification_delay_minutes?: number;
  sms_enabled?: boolean;
  email_enabled?: boolean;
}
export interface AcademicYearResponse {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
  total_school_days: number;
  created_at: string;
  updated_at: string;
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
export interface AcademicYearListParams {
  page?: number;
  page_size?: number;
}
export interface AcademicYearListResponse {
  items: AcademicYearResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface AttendanceExportParams {
  format: ExportFormat;
  class_id?: string;
  start_date: string;
  end_date: string;
}
export interface StudentExportParams {
  format: ExportFormat;
  grade_level?: string;
  section?: string;
  status?: StudentStatus;
}
export interface AttendanceTrendsParams {
  period: TrendPeriod;
  class_id?: string;
  grade_level?: string;
}