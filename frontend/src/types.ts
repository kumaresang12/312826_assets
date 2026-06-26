export const GRADE_LEVEL_OPTIONS = ['9', '10', '11', '12'] as const;
export type GradeLevel = typeof GRADE_LEVEL_OPTIONS[number];
export const STUDENT_STATUS_OPTIONS = ['active', 'inactive', 'graduated', 'transferred'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'excused'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];
export interface StudentResponse {
  id: string;
  student_number: string;
  full_name: string;
  email: string;
  phone: string | null;
  grade_level: GradeLevel;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  status: StudentStatus;
  enrolled_classes_count: number;
  created_at: string;
  updated_at: string;
}
export interface StudentCreate {
  full_name: string;
  email: string;
  phone?: string;
  grade_level: GradeLevel;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  status?: StudentStatus;
}
export interface StudentUpdate {
  full_name?: string;
  email?: string;
  phone?: string;
  grade_level?: GradeLevel;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  status?: StudentStatus;
}
export interface StudentListParams {
  search?: string;
  class_id?: string;
  grade_level?: GradeLevel;
  status?: StudentStatus;
  sort_by?: 'full_name' | 'grade_level' | 'created_at';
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
export interface ClassResponse {
  id: string;
  class_name: string;
  course_code: string;
  teacher_name: string;
  schedule: string | null;
  academic_period: string;
  room_number: string | null;
  enrollment_count: number;
  created_at: string;
  updated_at: string;
}
export interface ClassCreate {
  class_name: string;
  course_code: string;
  teacher_name: string;
  schedule?: string;
  academic_period: string;
  room_number?: string;
}
export interface ClassUpdate {
  class_name?: string;
  course_code?: string;
  teacher_name?: string;
  schedule?: string;
  academic_period?: string;
  room_number?: string;
}
export interface ClassListParams {
  search?: string;
  teacher_id?: string;
  academic_period?: string;
  sort_by?: 'class_name' | 'course_code' | 'created_at';
  order?: SortOrder;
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
export interface ClassStudentsResponse {
  items: StudentResponse[];
  total: number;
}
export interface EnrollmentResponse {
  id: string;
  class_id: string;
  student_id: string;
  enrolled_at: string;
}
export interface AttendanceResponse {
  id: string;
  student_id: string;
  student_name: string;
  class_id: string;
  class_name: string;
  date: string;
  time_in: string | null;
  status: AttendanceStatus;
  notes: string | null;
  recorded_by: string | null;
  created_at: string;
  updated_at: string;
}
export interface AttendanceCreate {
  student_id: string;
  class_id: string;
  date: string;
  time_in?: string;
  status: AttendanceStatus;
  notes?: string;
}
export interface AttendanceUpdate {
  time_in?: string;
  status?: AttendanceStatus;
  notes?: string;
}
export interface AttendanceListParams {
  class_id?: string;
  student_id?: string;
  status?: AttendanceStatus;
  date_from?: string;
  date_to?: string;
  sort_by?: 'date' | 'student_name' | 'status' | 'created_at';
  order?: SortOrder;
  page?: number;
  page_size?: number;
}
export interface AttendanceListResponse {
  items: AttendanceResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface BulkAttendanceRecord {
  student_id: string;
  status: AttendanceStatus;
  time_in?: string;
  notes?: string;
}
export interface BulkAttendanceCreate {
  class_id: string;
  date: string;
  records: BulkAttendanceRecord[];
}
export interface BulkAttendanceResponse {
  created_count: number;
  records: AttendanceResponse[];
}
export interface DashboardStats {
  date: string;
  total_students: number;
  total_classes: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  excused_count: number;
  attendance_rate: number;
  classes_needing_attendance: number;
}
export interface DashboardStatsParams {
  class_id?: string;
  date?: string;
}
export interface StatusBreakdown {
  present: number;
  absent: number;
  late: number;
  excused: number;
}
export interface StudentSummary {
  student_id: string;
  student_name: string;
  present_days: number;
  absent_days: number;
  late_days: number;
  excused_days: number;
  attendance_rate: number;
}
export interface AttendanceSummaryReport {
  date_from: string;
  date_to: string;
  total_records: number;
  overall_attendance_rate: number;
  status_breakdown: StatusBreakdown;
  student_summaries: StudentSummary[];
}
export interface AttendanceSummaryParams {
  class_id?: string;
  student_id?: string;
  date_from: string;
  date_to: string;
  format?: 'json' | 'csv';
}