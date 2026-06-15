export const STUDENT_STATUS_OPTIONS = ['active', 'inactive', 'graduated', 'transferred'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const GRADE_LEVEL_OPTIONS = ['freshman', 'sophomore', 'junior', 'senior'] as const;
export type GradeLevel = typeof GRADE_LEVEL_OPTIONS[number];
export const CLASS_STATUS_OPTIONS = ['active', 'inactive', 'archived'] as const;
export type ClassStatus = typeof CLASS_STATUS_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'excused', 'early_departure'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];
export const GROUP_BY_OPTIONS = ['day', 'week', 'month'] as const;
export type GroupBy = typeof GROUP_BY_OPTIONS[number];
export interface Student {
  id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  date_of_birth: string | null;
  grade_level: GradeLevel;
  class_id: string | null;
  class_name: string | null;
  photo_url: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  status: StudentStatus;
  enrollment_date: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface StudentCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  date_of_birth?: string | null;
  grade_level: GradeLevel;
  class_id?: string | null;
  photo_url?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  status: StudentStatus;
  enrollment_date: string;
  notes?: string | null;
}
export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string | null;
  date_of_birth?: string | null;
  grade_level?: GradeLevel;
  class_id?: string | null;
  photo_url?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  status?: StudentStatus;
  notes?: string | null;
}
export interface StudentListParams {
  search?: string;
  class_id?: string;
  status?: StudentStatus;
  grade_level?: GradeLevel;
  sort_by?: 'last_name' | 'first_name' | 'student_number' | 'created_at';
  order?: SortOrder;
  page?: number;
  page_size?: number;
}
export interface StudentListResponse {
  items: Student[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface Class {
  id: string;
  class_code: string;
  name: string;
  description: string | null;
  academic_year: string;
  room_number: string | null;
  schedule: string | null;
  capacity: number;
  student_count: number;
  status: ClassStatus;
  created_at: string;
  updated_at: string;
}
export interface ClassCreate {
  name: string;
  description?: string | null;
  academic_year: string;
  room_number?: string | null;
  schedule?: string | null;
  capacity: number;
  status: ClassStatus;
}
export interface ClassUpdate {
  name?: string;
  description?: string | null;
  academic_year?: string;
  room_number?: string | null;
  schedule?: string | null;
  capacity?: number;
  status?: ClassStatus;
}
export interface ClassListParams {
  search?: string;
  academic_year?: string;
  status?: ClassStatus;
  sort_by?: 'name' | 'class_code' | 'created_at';
  order?: SortOrder;
  page?: number;
  page_size?: number;
}
export interface ClassListResponse {
  items: Class[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ClassStudentsResponse {
  items: Student[];
  total: number;
}
export interface AttendanceRecord {
  id: string;
  student_id: string;
  student_name: string;
  student_number: string;
  class_id: string;
  class_name: string;
  attendance_date: string;
  status: AttendanceStatus;
  check_in_time: string | null;
  check_out_time: string | null;
  notes: string | null;
  recorded_by: string | null;
  version: number;
  created_at: string;
  updated_at: string;
}
export interface AttendanceCreate {
  student_id: string;
  class_id: string;
  attendance_date: string;
  status: AttendanceStatus;
  check_in_time?: string | null;
  check_out_time?: string | null;
  notes?: string | null;
  recorded_by?: string | null;
}
export interface AttendanceUpdate {
  status?: AttendanceStatus;
  check_in_time?: string | null;
  check_out_time?: string | null;
  notes?: string | null;
  version?: number;
}
export interface AttendanceListParams {
  class_id?: string;
  student_id?: string;
  date?: string;
  date_from?: string;
  date_to?: string;
  status?: AttendanceStatus;
  sort_by?: 'attendance_date' | 'student_name' | 'created_at';
  order?: SortOrder;
  page?: number;
  page_size?: number;
}
export interface AttendanceListResponse {
  items: AttendanceRecord[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface BulkAttendanceRecord {
  student_id: string;
  status: AttendanceStatus;
  check_in_time?: string | null;
  notes?: string | null;
}
export interface BulkAttendanceCreate {
  class_id: string;
  attendance_date: string;
  records: BulkAttendanceRecord[];
  recorded_by?: string | null;
}
export interface BulkAttendanceResponse {
  success: boolean;
  created_count: number;
  updated_count: number;
  validation_passed: boolean;
  records: AttendanceRecord[];
}
export interface ValidationResult {
  is_valid: boolean;
  total_students_in_class: number;
  records_provided: number;
  missing_students: string[];
  duplicate_records: string[];
  invalid_students: string[];
  errors: string[];
}
export interface WeeklyTrend {
  date: string;
  attendance_rate: number;
}
export interface DashboardStats {
  date: string;
  total_students: number;
  total_classes: number;
  attendance_recorded_today: number;
  present_today: number;
  absent_today: number;
  late_today: number;
  excused_today: number;
  attendance_rate_today: number;
  classes_completed_today: number;
  classes_pending_today: number;
  weekly_trend: WeeklyTrend[];
}
export interface SummaryByStatus {
  present: number;
  absent: number;
  late: number;
  excused: number;
  early_departure: number;
}
export interface SummaryDataItem {
  period: string;
  total_records: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  attendance_rate: number;
}
export interface AttendanceSummaryReport {
  date_from: string;
  date_to: string;
  total_school_days: number;
  overall_attendance_rate: number;
  summary_by_status: SummaryByStatus;
  data: SummaryDataItem[];
}
export interface AttendanceSummaryParams {
  class_id?: string;
  student_id?: string;
  date_from: string;
  date_to: string;
  group_by?: GroupBy;
}
export interface StudentAttendanceReport {
  student: Student;
  date_from: string;
  date_to: string;
  total_school_days: number;
  days_present: number;
  days_absent: number;
  days_late: number;
  days_excused: number;
  attendance_rate: number;
  recent_absences: AttendanceRecord[];
}
export interface HealthCheck {
  status: string;
  timestamp: string;
}