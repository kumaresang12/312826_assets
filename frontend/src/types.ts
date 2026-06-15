export interface PaginationMeta {
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}
export const STUDENT_STATUS_OPTIONS = ['active', 'inactive', 'graduated', 'withdrawn', 'suspended'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const GENDER_OPTIONS = ['male', 'female', 'other', 'prefer_not_to_say'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export interface Student {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  date_of_birth?: string | null;
  gender?: Gender | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  country?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  photo_url?: string | null;
  biometric_id?: string | null;
  status: StudentStatus;
  enrollment_date: string;
  graduation_date?: string | null;
  batch_id?: string | null;
  program_id?: string | null;
  batch_name?: string | null;
  program_name?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}
export interface StudentCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  date_of_birth?: string | null;
  gender?: Gender | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  country?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  photo_url?: string | null;
  biometric_id?: string | null;
  status?: StudentStatus;
  enrollment_date: string;
  batch_id?: string | null;
  program_id?: string | null;
  notes?: string | null;
}
export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string | null;
  date_of_birth?: string | null;
  gender?: Gender | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  country?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  photo_url?: string | null;
  biometric_id?: string | null;
  status?: StudentStatus;
  graduation_date?: string | null;
  batch_id?: string | null;
  program_id?: string | null;
  notes?: string | null;
}
export interface StudentListResponse {
  data: Student[];
  meta: PaginationMeta;
}
export interface StudentListParams {
  search?: string;
  batch_id?: string;
  program_id?: string;
  status?: StudentStatus;
  enrollment_year?: number;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export const DOCUMENT_TYPE_OPTIONS = ['id_card', 'transcript', 'certificate', 'photo', 'medical', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export interface Document {
  id: string;
  student_id: string;
  document_type: DocumentType;
  name: string;
  file_url: string;
  file_size: number;
  mime_type: string;
  description?: string | null;
  uploaded_by?: string | null;
  created_at: string;
  updated_at: string;
}
export interface DocumentCreate {
  document_type: DocumentType;
  name: string;
  file_url: string;
  file_size: number;
  mime_type: string;
  description?: string | null;
}
export interface DocumentListResponse {
  data: Document[];
  meta: PaginationMeta;
}
export interface AttendanceSummary {
  student_id: string;
  student_name: string;
  total_sessions: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  excused_count: number;
  attendance_rate: number;
  by_course: Array<{
    course_id: string;
    course_name: string;
    total_sessions: number;
    present_count: number;
    attendance_rate: number;
  }>;
}
export const PROGRAM_STATUS_OPTIONS = ['active', 'inactive', 'archived'] as const;
export type ProgramStatus = typeof PROGRAM_STATUS_OPTIONS[number];
export interface Program {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  department_id?: string | null;
  department_name?: string | null;
  duration_months: number;
  total_credits?: number | null;
  status: ProgramStatus;
  created_at: string;
  updated_at: string;
}
export interface ProgramCreate {
  code: string;
  name: string;
  description?: string | null;
  department_id?: string | null;
  duration_months: number;
  total_credits?: number | null;
  status?: ProgramStatus;
}
export interface ProgramUpdate {
  code?: string;
  name?: string;
  description?: string | null;
  department_id?: string | null;
  duration_months?: number;
  total_credits?: number | null;
  status?: ProgramStatus;
}
export interface ProgramListResponse {
  data: Program[];
  meta: PaginationMeta;
}
export interface ProgramListParams {
  search?: string;
  status?: ProgramStatus;
  department_id?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export const BATCH_STATUS_OPTIONS = ['upcoming', 'active', 'completed', 'cancelled'] as const;
export type BatchStatus = typeof BATCH_STATUS_OPTIONS[number];
export interface Batch {
  id: string;
  name: string;
  code: string;
  program_id: string;
  program_name?: string | null;
  start_date: string;
  end_date: string;
  capacity: number;
  enrolled_count: number;
  status: BatchStatus;
  coordinator_id?: string | null;
  coordinator_name?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}
export interface BatchCreate {
  name: string;
  code: string;
  program_id: string;
  start_date: string;
  end_date: string;
  capacity: number;
  status?: BatchStatus;
  coordinator_id?: string | null;
  notes?: string | null;
}
export interface BatchUpdate {
  name?: string;
  code?: string;
  start_date?: string;
  end_date?: string;
  capacity?: number;
  status?: BatchStatus;
  coordinator_id?: string | null;
  notes?: string | null;
}
export interface BatchListResponse {
  data: Batch[];
  meta: PaginationMeta;
}
export interface BatchListParams {
  search?: string;
  program_id?: string;
  status?: BatchStatus;
  start_date_from?: string;
  start_date_to?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export const COURSE_STATUS_OPTIONS = ['active', 'inactive', 'archived'] as const;
export type CourseStatus = typeof COURSE_STATUS_OPTIONS[number];
export interface Course {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  program_id?: string | null;
  program_name?: string | null;
  credits: number;
  hours: number;
  instructor_id?: string | null;
  instructor_name?: string | null;
  status: CourseStatus;
  created_at: string;
  updated_at: string;
}
export interface CourseCreate {
  code: string;
  name: string;
  description?: string | null;
  program_id?: string | null;
  credits?: number;
  hours?: number;
  instructor_id?: string | null;
  status?: CourseStatus;
}
export interface CourseUpdate {
  code?: string;
  name?: string;
  description?: string | null;
  program_id?: string | null;
  credits?: number;
  hours?: number;
  instructor_id?: string | null;
  status?: CourseStatus;
}
export interface CourseListResponse {
  data: Course[];
  meta: PaginationMeta;
}
export interface CourseListParams {
  search?: string;
  program_id?: string;
  instructor_id?: string;
  status?: CourseStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export const INSTRUCTOR_STATUS_OPTIONS = ['active', 'inactive', 'on_leave'] as const;
export type InstructorStatus = typeof INSTRUCTOR_STATUS_OPTIONS[number];
export interface Instructor {
  id: string;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  department_id?: string | null;
  department_name?: string | null;
  specialization?: string | null;
  qualification?: string | null;
  photo_url?: string | null;
  hire_date?: string | null;
  status: InstructorStatus;
  created_at: string;
  updated_at: string;
}
export interface InstructorCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  department_id?: string | null;
  specialization?: string | null;
  qualification?: string | null;
  photo_url?: string | null;
  hire_date?: string | null;
  status?: InstructorStatus;
}
export interface InstructorUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string | null;
  department_id?: string | null;
  specialization?: string | null;
  qualification?: string | null;
  photo_url?: string | null;
  hire_date?: string | null;
  status?: InstructorStatus;
}
export interface InstructorListResponse {
  data: Instructor[];
  meta: PaginationMeta;
}
export interface InstructorListParams {
  search?: string;
  department_id?: string;
  status?: InstructorStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export const DAY_OF_WEEK_OPTIONS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;
export type DayOfWeek = typeof DAY_OF_WEEK_OPTIONS[number];
export interface Schedule {
  id: string;
  course_id: string;
  course_name?: string | null;
  batch_id: string;
  batch_name?: string | null;
  instructor_id: string;
  instructor_name?: string | null;
  room_id?: string | null;
  room_name?: string | null;
  day_of_week: DayOfWeek;
  start_time: string;
  end_time: string;
  effective_from: string;
  effective_to?: string | null;
  is_recurring: boolean;
  created_at: string;
  updated_at: string;
}
export interface ScheduleCreate {
  course_id: string;
  batch_id: string;
  instructor_id: string;
  room_id?: string | null;
  day_of_week: DayOfWeek;
  start_time: string;
  end_time: string;
  effective_from: string;
  effective_to?: string | null;
  is_recurring?: boolean;
}
export interface ScheduleUpdate {
  instructor_id?: string;
  room_id?: string | null;
  day_of_week?: DayOfWeek;
  start_time?: string;
  end_time?: string;
  effective_from?: string;
  effective_to?: string | null;
  is_recurring?: boolean;
}
export interface ScheduleListResponse {
  data: Schedule[];
  meta: PaginationMeta;
}
export interface ScheduleListParams {
  course_id?: string;
  batch_id?: string;
  instructor_id?: string;
  room_id?: string;
  date_from?: string;
  date_to?: string;
  day_of_week?: DayOfWeek;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export const SESSION_STATUS_OPTIONS = ['scheduled', 'in_progress', 'completed', 'cancelled'] as const;
export type SessionStatus = typeof SESSION_STATUS_OPTIONS[number];
export interface AttendanceSession {
  id: string;
  schedule_id?: string | null;
  course_id: string;
  course_name?: string | null;
  batch_id: string;
  batch_name?: string | null;
  instructor_id: string;
  instructor_name?: string | null;
  room_id?: string | null;
  room_name?: string | null;
  session_date: string;
  start_time: string;
  end_time?: string | null;
  status: SessionStatus;
  total_students: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  qr_code_token?: string | null;
  qr_code_expires_at?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}
export interface AttendanceSessionCreate {
  schedule_id?: string | null;
  course_id: string;
  batch_id: string;
  instructor_id: string;
  room_id?: string | null;
  session_date: string;
  start_time?: string | null;
  notes?: string | null;
}
export interface AttendanceSessionUpdate {
  instructor_id?: string;
  room_id?: string | null;
  session_date?: string;
  start_time?: string;
  end_time?: string | null;
  status?: SessionStatus;
  notes?: string | null;
}
export interface AttendanceSessionListResponse {
  data: AttendanceSession[];
  meta: PaginationMeta;
}
export interface AttendanceSessionListParams {
  schedule_id?: string;
  course_id?: string;
  batch_id?: string;
  instructor_id?: string;
  date_from?: string;
  date_to?: string;
  status?: SessionStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface QRCodeResponse {
  session_id: string;
  qr_code_token: string;
  qr_code_data: string;
  expires_at: string;
}
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'excused', 'early_leave'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export const CHECK_IN_METHOD_OPTIONS = ['biometric', 'qr_code', 'manual', 'auto'] as const;
export type CheckInMethod = typeof CHECK_IN_METHOD_OPTIONS[number];
export interface AttendanceRecord {
  id: string;
  session_id: string;
  student_id: string;
  student_name?: string | null;
  student_code?: string | null;
  status: AttendanceStatus;
  check_in_time?: string | null;
  check_out_time?: string | null;
  check_in_method: CheckInMethod;
  location_lat?: number | null;
  location_lng?: number | null;
  device_info?: string | null;
  remarks?: string | null;
  marked_by?: string | null;
  created_at: string;
  updated_at: string;
}
export interface AttendanceRecordCreate {
  session_id: string;
  student_id: string;
  status: AttendanceStatus;
  check_in_time?: string | null;
  check_in_method?: CheckInMethod;
  remarks?: string | null;
}
export interface AttendanceRecordUpdate {
  status?: AttendanceStatus;
  check_in_time?: string | null;
  check_out_time?: string | null;
  remarks?: string | null;
}
export interface AttendanceRecordListResponse {
  data: AttendanceRecord[];
  meta: PaginationMeta;
}
export interface AttendanceRecordListParams {
  session_id?: string;
  student_id?: string;
  course_id?: string;
  batch_id?: string;
  status?: AttendanceStatus;
  check_in_method?: CheckInMethod;
  date_from?: string;
  date_to?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface BulkAttendanceRecordCreate {
  session_id: string;
  records: Array<{
    student_id: string;
    status: AttendanceStatus;
    remarks?: string | null;
  }>;
}
export interface BulkAttendanceResult {
  success_count: number;
  error_count: number;
  records: AttendanceRecord[];
  errors: Array<{ student_id: string; error: string }>;
}
export interface QRCheckIn {
  qr_token: string;
  student_id: string;
  location_lat?: number | null;
  location_lng?: number | null;
  device_info?: string | null;
}
export interface BiometricCheckIn {
  biometric_id: string;
  session_id: string;
  device_id?: string | null;
}
export const LEAVE_TYPE_OPTIONS = ['sick', 'personal', 'family_emergency', 'academic', 'other'] as const;
export type LeaveType = typeof LEAVE_TYPE_OPTIONS[number];
export const LEAVE_STATUS_OPTIONS = ['pending', 'approved', 'rejected', 'cancelled'] as const;
export type LeaveStatus = typeof LEAVE_STATUS_OPTIONS[number];
export interface LeaveRequest {
  id: string;
  request_number: string;
  student_id: string;
  student_name?: string | null;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  reason: string;
  supporting_document_url?: string | null;
  status: LeaveStatus;
  reviewed_by?: string | null;
  reviewer_name?: string | null;
  reviewed_at?: string | null;
  review_comments?: string | null;
  created_at: string;
  updated_at: string;
}
export interface LeaveRequestCreate {
  student_id: string;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  reason: string;
  supporting_document_url?: string | null;
}
export interface LeaveRequestUpdate {
  leave_type?: LeaveType;
  start_date?: string;
  end_date?: string;
  reason?: string;
  supporting_document_url?: string | null;
}
export interface LeaveApproval {
  comments?: string | null;
}
export interface LeaveRejection {
  reason: string;
}
export interface LeaveRequestListResponse {
  data: LeaveRequest[];
  meta: PaginationMeta;
}
export interface LeaveRequestListParams {
  student_id?: string;
  status?: LeaveStatus;
  leave_type?: LeaveType;
  date_from?: string;
  date_to?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export const DEPARTMENT_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type DepartmentStatus = typeof DEPARTMENT_STATUS_OPTIONS[number];
export interface Department {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  head_id?: string | null;
  head_name?: string | null;
  status: DepartmentStatus;
  created_at: string;
  updated_at: string;
}
export interface DepartmentCreate {
  code: string;
  name: string;
  description?: string | null;
  head_id?: string | null;
  status?: DepartmentStatus;
}
export interface DepartmentUpdate {
  code?: string;
  name?: string;
  description?: string | null;
  head_id?: string | null;
  status?: DepartmentStatus;
}
export interface DepartmentListResponse {
  data: Department[];
  meta: PaginationMeta;
}
export interface DepartmentListParams {
  search?: string;
  status?: DepartmentStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export const ROOM_TYPE_OPTIONS = ['classroom', 'lab', 'lecture_hall', 'seminar_room', 'workshop'] as const;
export type RoomType = typeof ROOM_TYPE_OPTIONS[number];
export const ROOM_STATUS_OPTIONS = ['available', 'occupied', 'maintenance'] as const;
export type RoomStatus = typeof ROOM_STATUS_OPTIONS[number];
export interface Room {
  id: string;
  name: string;
  code: string;
  building: string;
  floor: number;
  capacity: number;
  room_type: RoomType;
  facilities: string[];
  status: RoomStatus;
  created_at: string;
  updated_at: string;
}
export interface RoomCreate {
  name: string;
  code: string;
  building: string;
  floor?: number;
  capacity: number;
  room_type: RoomType;
  facilities?: string[] | null;
  status?: RoomStatus;
}
export interface RoomUpdate {
  name?: string;
  code?: string;
  building?: string;
  floor?: number;
  capacity?: number;
  room_type?: RoomType;
  facilities?: string[] | null;
  status?: RoomStatus;
}
export interface RoomListResponse {
  data: Room[];
  meta: PaginationMeta;
}
export interface RoomListParams {
  search?: string;
  building?: string;
  room_type?: RoomType;
  min_capacity?: number;
  status?: RoomStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export const REPORT_TYPE_OPTIONS = ['attendance_summary', 'student_performance', 'course_analytics', 'batch_comparison', 'instructor_workload', 'custom'] as const;
export type ReportType = typeof REPORT_TYPE_OPTIONS[number];
export interface Report {
  id: string;
  name: string;
  description?: string | null;
  report_type: ReportType;
  configuration: Record<string, unknown>;
  created_by: string;
  creator_name?: string | null;
  is_scheduled: boolean;
  schedule_cron?: string | null;
  last_run_at?: string | null;
  created_at: string;
  updated_at: string;
}
export interface ReportCreate {
  name: string;
  description?: string | null;
  report_type: ReportType;
  configuration: Record<string, unknown>;
  is_scheduled?: boolean;
  schedule_cron?: string | null;
}
export interface ReportUpdate {
  name?: string;
  description?: string | null;
  configuration?: Record<string, unknown>;
  is_scheduled?: boolean;
  schedule_cron?: string | null;
}
export interface ReportListResponse {
  data: Report[];
  meta: PaginationMeta;
}
export interface ReportListParams {
  search?: string;
  report_type?: ReportType;
  created_by?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ReportRunParameters {
  date_from?: string | null;
  date_to?: string | null;
  filters?: Record<string, unknown> | null;
}
export interface ReportResult {
  report_id: string;
  report_name: string;
  generated_at: string;
  parameters: Record<string, unknown>;
  summary: Record<string, unknown>;
  data: Array<Record<string, unknown>>;
  charts: Array<Record<string, unknown>>;
}
export interface ExportResponse {
  download_url: string;
  file_name: string;
  expires_at: string;
}
export interface DashboardOverview {
  total_students: number;
  active_students: number;
  total_instructors: number;
  active_batches: number;
  active_courses: number;
  todays_sessions: number;
  sessions_in_progress: number;
  overall_attendance_rate: number;
  pending_leave_requests: number;
  recent_alerts_count: number;
  attendance_by_status: {
    present: number;
    absent: number;
    late: number;
    excused: number;
  };
}
export interface AttendanceTrends {
  period: 'daily' | 'weekly' | 'monthly';
  data_points: Array<{
    date: string;
    attendance_rate: number;
    present_count: number;
    absent_count: number;
    total_sessions: number;
  }>;
}
export interface RealTimeStats {
  timestamp: string;
  active_sessions: number;
  students_checked_in_today: number;
  current_hour_attendance_rate: number;
  live_sessions: Array<{
    session_id: string;
    course_name: string;
    batch_name: string;
    instructor_name: string;
    present_count: number;
    total_students: number;
    started_at: string;
  }>;
}
export const ALERT_TYPE_OPTIONS = ['low_attendance', 'absent_streak', 'session_not_started', 'capacity_exceeded', 'system_error'] as const;
export type AlertType = typeof ALERT_TYPE_OPTIONS[number];
export const SEVERITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export interface Alert {
  id: string;
  alert_type: AlertType;
  severity: Severity;
  title: string;
  message: string;
  entity_type?: string | null;
  entity_id?: string | null;
  is_acknowledged: boolean;
  acknowledged_by?: string | null;
  acknowledged_at?: string | null;
  created_at: string;
}
export interface AlertListResponse {
  data: Alert[];
  meta: PaginationMeta;
}
export interface AlertListParams {
  severity?: Severity;
  acknowledged?: boolean;
  page?: number;
  page_size?: number;
}
export const NOTIFICATION_TYPE_OPTIONS = ['attendance_reminder', 'leave_status', 'schedule_change', 'announcement', 'alert'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export const NOTIFICATION_CHANNEL_OPTIONS = ['email', 'sms', 'push', 'in_app'] as const;
export type NotificationChannel = typeof NOTIFICATION_CHANNEL_OPTIONS[number];
export const RECIPIENT_TYPE_OPTIONS = ['student', 'instructor', 'coordinator', 'all'] as const;
export type RecipientType = typeof RECIPIENT_TYPE_OPTIONS[number];
export const NOTIFICATION_STATUS_OPTIONS = ['pending', 'sent', 'delivered', 'failed'] as const;
export type NotificationStatus = typeof NOTIFICATION_STATUS_OPTIONS[number];
export interface Notification {
  id: string;
  title: string;
  message: string;
  notification_type: NotificationType;
  channel: NotificationChannel;
  recipient_type: RecipientType;
  recipient_id?: string | null;
  recipient_email?: string | null;
  status: NotificationStatus;
  sent_at?: string | null;
  error_message?: string | null;
  created_at: string;
}
export interface NotificationCreate {
  title: string;
  message: string;
  notification_type: NotificationType;
  channel: NotificationChannel;
  recipient_type?: RecipientType;
  recipient_id?: string | null;
}
export interface NotificationListResponse {
  data: Notification[];
  meta: PaginationMeta;
}
export interface NotificationListParams {
  recipient_type?: RecipientType;
  status?: NotificationStatus;
  channel?: NotificationChannel;
  date_from?: string;
  date_to?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface BulkNotificationCreate {
  title: string;
  message: string;
  notification_type: NotificationType;
  channel: NotificationChannel;
  recipient_type: 'student' | 'instructor' | 'coordinator';
  recipient_ids: string[];
  batch_id?: string | null;
}
export interface BulkNotificationResult {
  queued_count: number;
  notification_ids: string[];
}
export const ENROLLMENT_STATUS_OPTIONS = ['pending', 'active', 'completed', 'dropped', 'transferred'] as const;
export type EnrollmentStatus = typeof ENROLLMENT_STATUS_OPTIONS[number];
export interface Enrollment {
  id: string;
  student_id: string;
  student_name?: string | null;
  student_code?: string | null;
  batch_id: string;
  batch_name?: string | null;
  course_id?: string | null;
  course_name?: string | null;
  enrollment_date: string;
  status: EnrollmentStatus;
  completion_date?: string | null;
  grade?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}
export interface EnrollmentCreate {
  student_id: string;
  batch_id: string;
  course_id?: string | null;
  enrollment_date: string;
  status?: EnrollmentStatus;
  notes?: string | null;
}
export interface EnrollmentUpdate {
  status?: EnrollmentStatus;
  completion_date?: string | null;
  grade?: string | null;
  notes?: string | null;
}
export interface EnrollmentListResponse {
  data: Enrollment[];
  meta: PaginationMeta;
}
export interface EnrollmentListParams {
  student_id?: string;
  batch_id?: string;
  course_id?: string;
  status?: EnrollmentStatus;
  enrollment_date_from?: string;
  enrollment_date_to?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface BulkEnrollmentCreate {
  batch_id: string;
  student_ids: string[];
  course_id?: string | null;
  enrollment_date: string;
}
export interface BulkEnrollmentResult {
  success_count: number;
  error_count: number;
  enrollments: Enrollment[];
  errors: Array<{ student_id: string; error: string }>;
}
export const USER_ROLE_OPTIONS = ['admin', 'director', 'coordinator', 'instructor', 'student'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];
export const USER_STATUS_OPTIONS = ['active', 'inactive', 'locked'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];
export interface User {
  id: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  status: UserStatus;
  avatar_url?: string | null;
  last_login?: string | null;
  created_at: string;
  updated_at: string;
}
export interface UserCreate {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  password: string;
  avatar_url?: string | null;
  status?: UserStatus;
}
export interface UserUpdate {
  email?: string;
  first_name?: string;
  last_name?: string;
  role?: UserRole;
  avatar_url?: string | null;
  status?: UserStatus;
}
export interface UserListResponse {
  data: User[];
  meta: PaginationMeta;
}
export interface UserListParams {
  search?: string;
  role?: UserRole;
  status?: UserStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export const TIME_FORMAT_OPTIONS = ['12h', '24h'] as const;
export type TimeFormat = typeof TIME_FORMAT_OPTIONS[number];
export interface SystemSettings {
  institution_name: string;
  institution_logo_url?: string | null;
  timezone: string;
  date_format: string;
  time_format: TimeFormat;
  attendance_late_threshold_minutes: number;
  qr_code_validity_minutes: number;
  low_attendance_alert_threshold: number;
  absent_streak_alert_days: number;
  email_notifications_enabled: boolean;
  sms_notifications_enabled: boolean;
  push_notifications_enabled: boolean;
  biometric_enabled: boolean;
  qr_code_enabled: boolean;
  geolocation_required: boolean;
  updated_at: string;
}
export interface SystemSettingsUpdate {
  institution_name?: string;
  institution_logo_url?: string | null;
  timezone?: string;
  date_format?: string;
  time_format?: TimeFormat;
  attendance_late_threshold_minutes?: number;
  qr_code_validity_minutes?: number;
  low_attendance_alert_threshold?: number;
  absent_streak_alert_days?: number;
  email_notifications_enabled?: boolean;
  sms_notifications_enabled?: boolean;
  push_notifications_enabled?: boolean;
  biometric_enabled?: boolean;
  qr_code_enabled?: boolean;
  geolocation_required?: boolean;
}
export const AUDIT_ACTION_OPTIONS = ['create', 'update', 'delete', 'login', 'logout', 'export'] as const;
export type AuditAction = typeof AUDIT_ACTION_OPTIONS[number];
export interface AuditLog {
  id: string;
  user_id?: string | null;
  user_name?: string | null;
  action: AuditAction;
  entity_type: string;
  entity_id?: string | null;
  old_values?: Record<string, unknown> | null;
  new_values?: Record<string, unknown> | null;
  ip_address?: string | null;
  user_agent?: string | null;
  timestamp: string;
}
export interface AuditLogListResponse {
  data: AuditLog[];
  meta: PaginationMeta;
}
export interface AuditLogListParams {
  user_id?: string;
  action?: AuditAction;
  entity_type?: string;
  entity_id?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}