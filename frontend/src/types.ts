export const CLASS_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type ClassStatus = typeof CLASS_STATUS_OPTIONS[number];
export const ENROLLMENT_STATUS_OPTIONS = ['enrolled', 'withdrawn', 'graduated'] as const;
export type EnrollmentStatus = typeof ENROLLMENT_STATUS_OPTIONS[number];
export const TEACHER_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type TeacherStatus = typeof TEACHER_STATUS_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export interface ClassResponse {
  id: string;
  name: string;
  grade_level: string;
  academic_year: string;
  status: ClassStatus;
  student_count: number;
  teacher_count: number;
  created_at: string;
  updated_at: string;
}
export interface ClassCreate {
  name: string;
  grade_level: string;
  academic_year: string;
}
export interface ClassUpdate {
  name?: string;
  grade_level?: string;
  academic_year?: string;
  status?: ClassStatus;
}
export interface ClassListResponse {
  items: ClassResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ClassListParams {
  search?: string;
  grade_level?: string;
  status?: ClassStatus;
  teacher_id?: string;
  page?: number;
  page_size?: number;
}
export interface StudentResponse {
  id: string;
  first_name: string;
  last_name: string;
  grade_level: string;
  enrollment_status: EnrollmentStatus;
  enrollment_date: string;
  created_at: string;
  updated_at: string;
}
export interface StudentCreate {
  first_name: string;
  last_name: string;
  grade_level: string;
  enrollment_date?: string;
}
export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  grade_level?: string;
  enrollment_status?: EnrollmentStatus;
}
export interface StudentListResponse {
  items: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface StudentListParams {
  search?: string;
  grade_level?: string;
  enrollment_status?: EnrollmentStatus;
  class_id?: string;
  page?: number;
  page_size?: number;
}
export interface StudentClassEnrollmentResponse {
  id: string;
  student_id: string;
  class_id: string;
  enrolled_at: string;
}
export interface TeacherResponse {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  status: TeacherStatus;
  created_at: string;
  updated_at: string;
}
export interface TeacherCreate {
  first_name: string;
  last_name: string;
  email: string;
}
export interface TeacherUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  status?: TeacherStatus;
}
export interface TeacherListResponse {
  items: TeacherResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TeacherListParams {
  search?: string;
  status?: TeacherStatus;
  page?: number;
  page_size?: number;
}
export interface TeacherClassAssignmentResponse {
  id: string;
  teacher_id: string;
  class_id: string;
  assigned_at: string;
}
export interface AttendanceResponse {
  id: string;
  student_id: string;
  class_id: string;
  date: string;
  status: AttendanceStatus;
  student_first_name: string;
  student_last_name: string;
  class_name: string;
  marked_at: string;
  last_modified_at: string;
  created_at: string;
  updated_at: string;
}
export interface AttendanceCreate {
  student_id: string;
  class_id: string;
  date: string;
  status: AttendanceStatus;
}
export interface AttendanceUpdate {
  status: AttendanceStatus;
}
export interface BulkAttendanceRecord {
  student_id: string;
  status: AttendanceStatus;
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
export interface AttendanceListResponse {
  items: AttendanceResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AttendanceListParams {
  class_id: string;
  date?: string;
  date_from?: string;
  date_to?: string;
  student_id?: string;
  status?: AttendanceStatus;
  page?: number;
  page_size?: number;
}
export interface AttendanceSummary {
  class_id: string;
  class_name: string;
  total_students: number;
  total_school_days: number;
  total_present: number;
  total_absent: number;
  attendance_rate: number;
}
export interface AttendanceSummaryResponse {
  summaries: AttendanceSummary[];
  date_from: string;
  date_to: string;
}
export interface AttendanceSummaryParams {
  class_id?: string;
  date_from: string;
  date_to: string;
}
export interface DashboardStatsResponse {
  total_students: number;
  total_teachers: number;
  total_classes: number;
  today_attendance_rate: number | null;
  classes_marked_today: number;
  classes_pending_today: number;
}
export interface TodayClassStatus {
  class_id: string;
  class_name: string;
  grade_level: string;
  student_count: number;
  marked_count: number;
  is_complete: boolean;
  present_count: number;
  absent_count: number;
}
export interface TodayAttendanceStatusResponse {
  date: string;
  classes: TodayClassStatus[];
}
export interface ClassStudentsResponse {
  items: StudentResponse[];
  total: number;
}
export interface ClassTeachersResponse {
  items: TeacherResponse[];
  total: number;
}
export interface TeacherClassesResponse {
  items: ClassResponse[];
  total: number;
}