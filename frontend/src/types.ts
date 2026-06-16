export const GRADE_LEVEL_OPTIONS = ['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'] as const;
export type GradeLevel = typeof GRADE_LEVEL_OPTIONS[number];
export const ENROLLMENT_STATUS_OPTIONS = ['active', 'inactive', 'transferred', 'graduated'] as const;
export type EnrollmentStatus = typeof ENROLLMENT_STATUS_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'excused', 'unexcused'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export const REASON_CODE_OPTIONS = ['illness', 'family_emergency', 'appointment', 'school_activity', 'transportation', 'other'] as const;
export type ReasonCode = typeof REASON_CODE_OPTIONS[number];
export const REPORT_TYPE_OPTIONS = ['daily_attendance', 'weekly_summary', 'monthly_summary', 'chronic_absence', 'compliance'] as const;
export type ReportType = typeof REPORT_TYPE_OPTIONS[number];
export const REPORT_STATUS_OPTIONS = ['pending', 'generating', 'completed', 'failed'] as const;
export type ReportStatus = typeof REPORT_STATUS_OPTIONS[number];
export const DOWNLOAD_FORMAT_OPTIONS = ['pdf', 'excel', 'csv'] as const;
export type DownloadFormat = typeof DOWNLOAD_FORMAT_OPTIONS[number];
export interface StudentResponse {
  id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  middle_name: string | null;
  full_name: string;
  date_of_birth: string;
  grade_level: GradeLevel;
  enrollment_status: EnrollmentStatus;
  email: string | null;
  phone: string | null;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  emergency_contact_relationship: string | null;
  has_iep: boolean;
  has_504_plan: boolean;
  has_accommodation: boolean;
  accommodation_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface StudentCreate {
  first_name: string;
  last_name: string;
  middle_name?: string | null;
  date_of_birth: string;
  grade_level: GradeLevel;
  enrollment_status: EnrollmentStatus;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  emergency_contact_relationship?: string | null;
  has_iep?: boolean;
  has_504_plan?: boolean;
  accommodation_notes?: string | null;
}
export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  middle_name?: string | null;
  date_of_birth?: string;
  grade_level?: GradeLevel;
  enrollment_status?: EnrollmentStatus;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  emergency_contact_relationship?: string | null;
  has_iep?: boolean;
  has_504_plan?: boolean;
  accommodation_notes?: string | null;
}
export interface StudentListParams {
  search?: string;
  grade_level?: GradeLevel;
  enrollment_status?: EnrollmentStatus;
  has_accommodation?: boolean;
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
export interface ClassResponse {
  id: string;
  class_name: string;
  subject: string;
  period: number;
  room_number: string;
  teacher_name: string | null;
  grade_level: GradeLevel | null;
  max_capacity: number;
  current_enrollment: number;
  schedule_days: string | null;
  created_at: string;
  updated_at: string;
}
export interface ClassCreate {
  class_name: string;
  subject: string;
  period: number;
  room_number: string;
  teacher_name?: string | null;
  grade_level?: GradeLevel | null;
  max_capacity?: number;
  schedule_days?: string;
}
export interface ClassUpdate {
  class_name?: string;
  subject?: string;
  period?: number;
  room_number?: string;
  teacher_name?: string | null;
  grade_level?: GradeLevel | null;
  max_capacity?: number;
  schedule_days?: string;
}
export interface ClassListParams {
  search?: string;
  teacher_id?: string;
  grade_level?: GradeLevel;
  subject?: string;
  period?: number;
  sort_by?: 'class_name' | 'period' | 'subject' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ClassListResponse {
  items: ClassResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface EnrollmentResponse {
  id: string;
  class_id: string;
  student_id: string;
  student_name: string;
  student_number: string;
  enrolled_at: string;
}
export interface EnrollmentCreate {
  student_id: string;
}
export interface EnrollmentListResponse {
  items: EnrollmentResponse[];
  total: number;
}
export interface AttendanceRecordResponse {
  id: string;
  student_id: string;
  student_name: string;
  student_number: string;
  class_id: string;
  class_name: string;
  date: string;
  status: AttendanceStatus;
  reason_code: ReasonCode | null;
  notes: string | null;
  arrival_time: string | null;
  created_at: string;
  updated_at: string;
}
export interface AttendanceRecordCreate {
  student_id: string;
  class_id: string;
  date: string;
  status: AttendanceStatus;
  reason_code?: ReasonCode | null;
  notes?: string | null;
  arrival_time?: string | null;
}
export interface AttendanceRecordUpdate {
  status?: AttendanceStatus;
  reason_code?: ReasonCode | null;
  notes?: string | null;
  arrival_time?: string | null;
}
export interface AttendanceBatchRecord {
  student_id: string;
  status: AttendanceStatus;
  reason_code?: ReasonCode | null;
  notes?: string | null;
  arrival_time?: string | null;
}
export interface AttendanceBatchCreate {
  class_id: string;
  date: string;
  records: AttendanceBatchRecord[];
}
export interface AttendanceBatchResponse {
  created_count: number;
  records: AttendanceRecordResponse[];
}
export interface AttendanceRecordListParams {
  class_id?: string;
  student_id?: string;
  date?: string;
  start_date?: string;
  end_date?: string;
  status?: AttendanceStatus;
  sort_by?: 'date' | 'student_name' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AttendanceRecordListResponse {
  items: AttendanceRecordResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AttendanceSummary {
  student_id: string;
  student_name: string;
  total_days: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  excused_count: number;
  unexcused_count: number;
  attendance_rate: number;
  is_chronic_absence: boolean;
}
export interface DashboardStats {
  date: string;
  total_students: number;
  total_classes: number;
  attendance_taken_today: number;
  attendance_pending_today: number;
  present_today: number;
  absent_today: number;
  late_today: number;
  daily_attendance_rate: number;
  chronic_absence_count: number;
  students_with_accommodations: number;
}
export interface ChronicAbsenceRecord {
  student_id: string;
  student_name: string;
  student_number: string;
  grade_level: string;
  total_days: number;
  absent_days: number;
  absence_rate: number;
  has_accommodation: boolean;
  last_absence_date: string | null;
}
export interface ChronicAbsenceParams {
  threshold_percent?: number;
  grade_level?: GradeLevel;
  page?: number;
  page_size?: number;
}
export interface ChronicAbsenceResponse {
  items: ChronicAbsenceRecord[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AttendanceTrendPoint {
  date: string;
  attendance_rate: number;
  present_count: number;
  absent_count: number;
  total_count: number;
}
export interface AttendanceTrendParams {
  start_date: string;
  end_date: string;
  granularity?: 'daily' | 'weekly' | 'monthly';
  class_id?: string;
}
export interface AttendanceTrendResponse {
  data_points: AttendanceTrendPoint[];
}
export interface ReportResponse {
  id: string;
  report_number: string;
  report_type: ReportType;
  title: string;
  status: ReportStatus;
  start_date: string;
  end_date: string;
  class_id: string | null;
  class_name: string | null;
  grade_level: string | null;
  include_details: boolean;
  file_url: string | null;
  error_message: string | null;
  created_at: string;
  completed_at: string | null;
}
export interface ReportCreate {
  report_type: ReportType;
  title?: string | null;
  start_date: string;
  end_date: string;
  class_id?: string | null;
  grade_level?: GradeLevel | null;
  include_details?: boolean;
}
export interface ReportListParams {
  report_type?: ReportType;
  status?: ReportStatus;
  start_date?: string;
  end_date?: string;
  sort_by?: 'created_at' | 'report_type' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ReportListResponse {
  items: ReportResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface HealthResponse {
  status: string;
  timestamp: string;
}