export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export const STUDENT_STATUS_OPTIONS = ['active', 'inactive', 'transferred', 'graduated'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const GENDER_OPTIONS = ['male', 'female', 'other', 'prefer_not_to_say'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const BLOOD_TYPE_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'unknown'] as const;
export type BloodType = typeof BLOOD_TYPE_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'leave'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export const RELATIONSHIP_OPTIONS = ['mother', 'father', 'guardian', 'grandparent', 'sibling', 'aunt', 'uncle', 'other'] as const;
export type Relationship = typeof RELATIONSHIP_OPTIONS[number];
export const NOTIFICATION_TYPE_OPTIONS = ['absence', 'chronic_absenteeism', 'report', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export const NOTIFICATION_STATUS_OPTIONS = ['pending', 'sent', 'failed', 'read'] as const;
export type NotificationStatus = typeof NOTIFICATION_STATUS_OPTIONS[number];
export const RECIPIENT_TYPE_OPTIONS = ['parent', 'teacher', 'admin'] as const;
export type RecipientType = typeof RECIPIENT_TYPE_OPTIONS[number];
export const CHANNEL_OPTIONS = ['email', 'sms', 'both'] as const;
export type Channel = typeof CHANNEL_OPTIONS[number];
export const REPORT_TYPE_OPTIONS = ['daily_attendance', 'weekly_attendance', 'monthly_attendance', 'student_directory', 'emergency_contacts', 'chronic_absenteeism'] as const;
export type ReportType = typeof REPORT_TYPE_OPTIONS[number];
export const REPORT_FORMAT_OPTIONS = ['pdf', 'excel', 'csv'] as const;
export type ReportFormat = typeof REPORT_FORMAT_OPTIONS[number];
export const REPORT_STATUS_OPTIONS = ['pending', 'generating', 'completed', 'failed'] as const;
export type ReportStatus = typeof REPORT_STATUS_OPTIONS[number];
export const FREQUENCY_OPTIONS = ['daily', 'weekly', 'monthly'] as const;
export type Frequency = typeof FREQUENCY_OPTIONS[number];
export const USER_ROLE_OPTIONS = ['admin', 'administrator', 'office_staff', 'teacher', 'parent'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];
export const USER_STATUS_OPTIONS = ['active', 'inactive', 'suspended'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['student', 'attendance', 'class', 'user', 'report', 'notification'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export const AUDIT_ACTION_OPTIONS = ['create', 'update', 'delete', 'view', 'export'] as const;
export type AuditAction = typeof AUDIT_ACTION_OPTIONS[number];
export const WIDGET_TYPE_OPTIONS = ['stats_card', 'attendance_chart', 'chronic_alerts', 'class_list', 'recent_activity', 'quick_search'] as const;
export type WidgetType = typeof WIDGET_TYPE_OPTIONS[number];
export const PERIOD_OPTIONS = ['week', 'month', 'quarter', 'year'] as const;
export type Period = typeof PERIOD_OPTIONS[number];
export const SORT_BY_STUDENT_OPTIONS = ['last_name', 'first_name', 'student_id', 'grade_level', 'created_at'] as const;
export type SortByStudent = typeof SORT_BY_STUDENT_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export interface EmergencyContactResponse {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  full_name: string;
  relationship: string;
  phone_primary: string;
  phone_secondary: string | null;
  email: string | null;
  is_primary: boolean;
  can_pickup: boolean;
  receive_notifications: boolean;
  priority: number;
  created_at: string;
  updated_at: string;
}
export interface StudentResponse {
  id: string;
  student_id_number: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  suffix: string | null;
  full_name: string;
  date_of_birth: string;
  gender: Gender | null;
  grade_level: string;
  section: string;
  enrollment_date: string | null;
  status: StudentStatus;
  address_line_1: string | null;
  address_line_2: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  country: string | null;
  email: string | null;
  phone: string | null;
  medical_conditions: string | null;
  allergies: string | null;
  medications: string | null;
  blood_type: string | null;
  medical_notes: string | null;
  photo_url: string | null;
  attendance_percentage: number;
  is_chronic_absentee: boolean;
  emergency_contacts: EmergencyContactResponse[];
  created_at: string;
  updated_at: string;
}
export interface StudentListResponse {
  items: StudentResponse[];
  meta: PaginationMeta;
}
export interface StudentCreateRequest {
  student_id_number: string;
  first_name: string;
  middle_name?: string;
  last_name: string;
  suffix?: string;
  date_of_birth: string;
  gender?: Gender;
  grade_level: string;
  section: string;
  enrollment_date?: string;
  status?: StudentStatus;
  address_line_1?: string;
  address_line_2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  country?: string;
  email?: string;
  phone?: string;
  medical_conditions?: string;
  allergies?: string;
  medications?: string;
  blood_type?: BloodType;
  medical_notes?: string;
  photo_url?: string;
}
export interface StudentUpdateRequest {
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  suffix?: string;
  date_of_birth?: string;
  gender?: Gender;
  grade_level?: string;
  section?: string;
  status?: StudentStatus;
  address_line_1?: string;
  address_line_2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  country?: string;
  email?: string;
  phone?: string;
  medical_conditions?: string;
  allergies?: string;
  medications?: string;
  blood_type?: BloodType;
  medical_notes?: string;
  photo_url?: string;
}
export interface StudentListParams {
  search?: string;
  grade_level?: string;
  section?: string;
  status?: StudentStatus;
  chronic_absenteeism?: boolean;
  sort_by?: SortByStudent;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface EmergencyContactCreateRequest {
  student_id: string;
  first_name: string;
  last_name: string;
  relationship: Relationship;
  phone_primary: string;
  phone_secondary?: string;
  email?: string;
  is_primary?: boolean;
  can_pickup?: boolean;
  receive_notifications?: boolean;
  priority?: number;
}
export interface EmergencyContactUpdateRequest {
  first_name?: string;
  last_name?: string;
  relationship?: Relationship;
  phone_primary?: string;
  phone_secondary?: string;
  email?: string;
  is_primary?: boolean;
  can_pickup?: boolean;
  receive_notifications?: boolean;
  priority?: number;
}
export interface EmergencyContactListResponse {
  items: EmergencyContactResponse[];
  meta: PaginationMeta;
}
export interface EmergencyContactListParams {
  student_id?: string;
  page?: number;
  page_size?: number;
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
  attendance_percentage_today: number | null;
  created_at: string;
  updated_at: string;
}
export interface ClassListResponse {
  items: ClassResponse[];
  meta: PaginationMeta;
}
export interface ClassCreateRequest {
  name: string;
  grade_level: string;
  section?: string;
  academic_year: string;
  teacher_id?: string;
  room_number?: string;
  capacity?: number;
}
export interface ClassUpdateRequest {
  name?: string;
  grade_level?: string;
  section?: string;
  teacher_id?: string;
  room_number?: string;
  capacity?: number;
}
export interface ClassListParams {
  search?: string;
  grade_level?: string;
  academic_year?: string;
  teacher_id?: string;
  sort_by?: string;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface ClassEnrollmentResponse {
  id: string;
  class_id: string;
  student_id: string;
  enrolled_at: string;
}
export interface AttendanceResponse {
  id: string;
  student_id: string;
  student_name: string;
  student_id_number: string;
  class_id: string;
  class_name: string;
  date: string;
  status: AttendanceStatus;
  arrival_time: string | null;
  departure_time: string | null;
  notes: string | null;
  marked_by_id: string;
  marked_by_name: string;
  is_corrected: boolean;
  correction_reason: string | null;
  created_at: string;
  updated_at: string;
}
export interface AttendanceListResponse {
  items: AttendanceResponse[];
  meta: PaginationMeta;
}
export interface AttendanceCreateRequest {
  student_id: string;
  class_id: string;
  date: string;
  status: AttendanceStatus;
  arrival_time?: string;
  departure_time?: string;
  notes?: string;
}
export interface AttendanceUpdateRequest {
  status: AttendanceStatus;
  arrival_time?: string;
  departure_time?: string;
  notes?: string;
  correction_reason: string;
}
export interface AttendanceListParams {
  class_id?: string;
  student_id?: string;
  date?: string;
  start_date?: string;
  end_date?: string;
  status?: AttendanceStatus;
  sort_by?: string;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface BulkAttendanceRecord {
  student_id: string;
  status: AttendanceStatus;
  arrival_time?: string;
  notes?: string;
}
export interface BulkAttendanceRequest {
  class_id: string;
  date: string;
  attendance_records: BulkAttendanceRecord[];
}
export interface BulkAttendanceResponse {
  class_id: string;
  date: string;
  total_students: number;
  marked_count: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  leave_count: number;
  attendance_records: AttendanceResponse[];
}
export interface AuditTrailEntry {
  id: string;
  entity_type: string;
  entity_id: string;
  action: AuditAction;
  changes: Record<string, unknown>;
  previous_values: Record<string, unknown> | null;
  user_id: string;
  user_name: string;
  ip_address: string;
  user_agent: string;
  created_at: string;
}
export interface AuditTrailListResponse {
  items: AuditTrailEntry[];
  meta: PaginationMeta;
}
export interface DashboardStatsResponse {
  date: string;
  total_students: number;
  total_classes: number;
  attendance_today: {
    present: number;
    absent: number;
    late: number;
    leave: number;
    not_marked: number;
    attendance_percentage: number;
  };
  chronic_absenteeism_count: number;
  pending_notifications: number;
  classes_attendance: {
    class_id: string;
    class_name: string;
    grade_level: string;
    student_count: number;
    present_count: number;
    attendance_percentage: number;
  }[];
}
export interface AttendanceTrendDataPoint {
  date: string;
  attendance_percentage: number;
  present: number;
  absent: number;
  late: number;
  leave: number;
}
export interface AttendanceTrendsResponse {
  period: string;
  start_date: string;
  end_date: string;
  average_attendance_percentage: number;
  data_points: AttendanceTrendDataPoint[];
}
export interface AttendanceTrendsParams {
  period?: Period;
  class_id?: string;
  grade_level?: string;
}
export interface ChronicAbsenteeItem {
  student_id: string;
  student_name: string;
  student_id_number: string;
  grade_level: string;
  section: string;
  absence_rate: number;
  total_absences: number;
  total_school_days: number;
  last_absence_date: string | null;
  notification_sent: boolean;
}
export interface ChronicAbsenteeismResponse {
  items: ChronicAbsenteeItem[];
  meta: PaginationMeta;
}
export interface ChronicAbsenteeismParams {
  grade_level?: string;
  class_id?: string;
  page?: number;
  page_size?: number;
}
export interface DashboardWidgetConfig {
  widget_id: string;
  widget_type: WidgetType;
  title: string;
  position: number;
  is_visible: boolean;
  config: Record<string, unknown>;
}
export interface DashboardWidgetsResponse {
  widgets: DashboardWidgetConfig[];
}
export interface DashboardWidgetsUpdateRequest {
  widgets: DashboardWidgetConfig[];
}
export interface NotificationResponse {
  id: string;
  type: string;
  recipient_type: string;
  recipient_id: string;
  recipient_name: string;
  recipient_email: string | null;
  recipient_phone: string | null;
  student_id: string | null;
  student_name: string | null;
  title: string;
  message: string;
  channel: string;
  status: NotificationStatus;
  sent_at: string | null;
  read_at: string | null;
  error_message: string | null;
  retry_count: number;
  created_at: string;
  updated_at: string;
}
export interface NotificationListResponse {
  items: NotificationResponse[];
  meta: PaginationMeta;
}
export interface NotificationCreateRequest {
  type: NotificationType;
  recipient_type: RecipientType;
  recipient_id: string;
  student_id?: string;
  title: string;
  message: string;
  channel?: Channel;
}
export interface NotificationUpdateRequest {
  status?: NotificationStatus;
}
export interface NotificationListParams {
  type?: NotificationType;
  status?: NotificationStatus;
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}
export interface ReportResponse {
  id: string;
  type: string;
  format: string;
  status: ReportStatus;
  file_name: string | null;
  file_size: number | null;
  file_url: string | null;
  parameters: Record<string, unknown>;
  generated_by_id: string;
  generated_by_name: string;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ReportListResponse {
  items: ReportResponse[];
  meta: PaginationMeta;
}
export interface ReportGenerateRequest {
  type: ReportType;
  format: ReportFormat;
  start_date?: string;
  end_date?: string;
  class_id?: string;
  grade_level?: string;
  include_medical_info?: boolean;
}
export interface ReportListParams {
  type?: ReportType;
  status?: ReportStatus;
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}
export interface ReportScheduleResponse {
  id: string;
  name: string;
  type: string;
  format: string;
  frequency: string;
  day_of_week: number | null;
  day_of_month: number | null;
  time_of_day: string;
  class_id: string | null;
  class_name: string | null;
  grade_level: string | null;
  recipients: string[];
  is_active: boolean;
  last_run_at: string | null;
  next_run_at: string | null;
  created_by_id: string;
  created_by_name: string;
  created_at: string;
  updated_at: string;
}
export interface ReportScheduleListResponse {
  items: ReportScheduleResponse[];
  meta: PaginationMeta;
}
export interface ReportScheduleCreateRequest {
  name: string;
  type: ReportType;
  format: ReportFormat;
  frequency: Frequency;
  day_of_week?: number;
  day_of_month?: number;
  time_of_day?: string;
  class_id?: string;
  grade_level?: string;
  recipients: string[];
  is_active?: boolean;
}
export interface ReportScheduleUpdateRequest {
  name?: string;
  format?: ReportFormat;
  frequency?: Frequency;
  day_of_week?: number;
  day_of_month?: number;
  time_of_day?: string;
  class_id?: string;
  grade_level?: string;
  recipients?: string[];
  is_active?: boolean;
}
export interface ReportScheduleListParams {
  type?: ReportType;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: string;
  phone: string | null;
  status: string;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface UserListResponse {
  items: UserResponse[];
  meta: PaginationMeta;
}
export interface UserCreateRequest {
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  phone?: string;
  status?: UserStatus;
}
export interface UserUpdateRequest {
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
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface AuditLogResponse {
  id: string;
  entity_type: string;
  entity_id: string;
  action: string;
  changes: Record<string, unknown>;
  previous_values: Record<string, unknown> | null;
  user_id: string;
  user_name: string;
  user_email: string;
  ip_address: string;
  user_agent: string;
  created_at: string;
}
export interface AuditLogListResponse {
  items: AuditLogResponse[];
  meta: PaginationMeta;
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
export interface SettingsResponse {
  school_name: string;
  school_address: string;
  school_phone: string;
  school_email: string;
  timezone: string;
  date_format: string;
  time_format: string;
  chronic_absenteeism_threshold: number;
  absence_notification_delay_minutes: number;
  auto_send_absence_notifications: boolean;
  default_notification_channel: Channel;
  current_academic_year_id: string | null;
  current_academic_year: string | null;
}
export interface SettingsUpdateRequest {
  school_name?: string;
  school_address?: string;
  school_phone?: string;
  school_email?: string;
  timezone?: string;
  date_format?: string;
  time_format?: string;
  chronic_absenteeism_threshold?: number;
  absence_notification_delay_minutes?: number;
  auto_send_absence_notifications?: boolean;
  default_notification_channel?: Channel;
  current_academic_year_id?: string;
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
export interface AcademicYearListResponse {
  items: AcademicYearResponse[];
  meta: PaginationMeta;
}
export interface AcademicYearCreateRequest {
  name: string;
  start_date: string;
  end_date: string;
  is_current?: boolean;
}
export interface AcademicYearUpdateRequest {
  name?: string;
  start_date?: string;
  end_date?: string;
  is_current?: boolean;
}
export interface AcademicYearListParams {
  is_current?: boolean;
  page?: number;
  page_size?: number;
}
export interface BulkImportResponse {
  total_rows: number;
  successful: number;
  failed: number;
  duplicates_skipped: number;
  errors: { row: number; field: string; message: string }[];
}
export interface DuplicateStudentGroup {
  match_score: number;
  match_reason: string;
  students: StudentResponse[];
}
export interface DuplicateStudentListResponse {
  items: DuplicateStudentGroup[];
  meta: PaginationMeta;
}
export interface MergeStudentsRequest {
  primary_student_id: string;
  secondary_student_ids: string[];
}