export const STUDENT_STATUS_OPTIONS = ['active', 'inactive', 'graduated', 'withdrawn'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const COURSE_STATUS_OPTIONS = ['active', 'inactive', 'completed'] as const;
export type CourseStatus = typeof COURSE_STATUS_OPTIONS[number];
export const SEMESTER_OPTIONS = ['fall', 'spring', 'summer'] as const;
export type Semester = typeof SEMESTER_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'excused', 'sick'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export const STUDENT_SORT_OPTIONS = ['last_name', 'first_name', 'student_id', 'created_at'] as const;
export type StudentSortBy = typeof STUDENT_SORT_OPTIONS[number];
export const COURSE_SORT_OPTIONS = ['course_code', 'name', 'created_at'] as const;
export type CourseSortBy = typeof COURSE_SORT_OPTIONS[number];
export const ATTENDANCE_SORT_OPTIONS = ['attendance_date', 'created_at'] as const;
export type AttendanceSortBy = typeof ATTENDANCE_SORT_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export interface StudentResponse {
  id: string;
  student_id_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  date_of_birth: string;
  status: StudentStatus;
  program: string | null;
  major: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  attendance_percentage: number | null;
  created_at: string;
  updated_at: string;
}
export interface StudentCreateRequest {
  student_id_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  date_of_birth: string;
  status?: StudentStatus;
  program?: string | null;
  major?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
}
export interface StudentUpdateRequest {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string | null;
  date_of_birth?: string;
  status?: StudentStatus;
  program?: string | null;
  major?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
}
export interface StudentListParams {
  search?: string;
  status?: StudentStatus;
  program?: string;
  sort_by?: StudentSortBy;
  order?: Order;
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
export interface CourseResponse {
  id: string;
  course_code: string;
  name: string;
  description: string | null;
  department: string;
  semester: Semester;
  year: number;
  instructor_name: string | null;
  max_capacity: number;
  enrolled_count: number;
  status: CourseStatus;
  created_at: string;
  updated_at: string;
}
export interface CourseCreateRequest {
  course_code: string;
  name: string;
  description?: string | null;
  department: string;
  semester: Semester;
  year: number;
  instructor_name?: string | null;
  max_capacity?: number;
  status?: CourseStatus;
}
export interface CourseUpdateRequest {
  name?: string;
  description?: string | null;
  department?: string;
  semester?: Semester;
  year?: number;
  instructor_name?: string | null;
  max_capacity?: number;
  status?: CourseStatus;
}
export interface CourseListParams {
  search?: string;
  department?: string;
  semester?: Semester;
  status?: CourseStatus;
  sort_by?: CourseSortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface CourseListResponse {
  items: CourseResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface EnrollmentResponse {
  id: string;
  student_id: string;
  course_id: string;
  student_name: string;
  student_id_number: string;
  enrolled_at: string;
}
export interface EnrollmentCreateRequest {
  student_id: string;
}
export interface EnrollmentListResponse {
  items: EnrollmentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AttendanceResponse {
  id: string;
  student_id: string;
  course_id: string;
  student_name: string;
  student_id_number: string;
  course_name: string;
  course_code: string;
  attendance_date: string;
  status: AttendanceStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface AttendanceCreateRequest {
  student_id: string;
  course_id: string;
  attendance_date: string;
  status: AttendanceStatus;
  notes?: string | null;
}
export interface AttendanceUpdateRequest {
  status?: AttendanceStatus;
  notes?: string | null;
}
export interface AttendanceListParams {
  course_id?: string;
  student_id?: string;
  status?: AttendanceStatus;
  date_from?: string;
  date_to?: string;
  sort_by?: AttendanceSortBy;
  order?: Order;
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
  notes?: string | null;
}
export interface BulkAttendanceCreateRequest {
  course_id: string;
  attendance_date: string;
  records: BulkAttendanceRecord[];
}
export interface BulkAttendanceResponse {
  created_count: number;
  records: AttendanceResponse[];
}
export interface DashboardSummaryResponse {
  total_students: number;
  active_students: number;
  total_courses: number;
  active_courses: number;
  overall_attendance_rate: number;
  at_risk_student_count: number;
  todays_attendance_count: number;
  recent_attendance_records: AttendanceResponse[];
}
export interface AtRiskStudentResponse {
  id: string;
  student_id_number: string;
  first_name: string;
  last_name: string;
  email: string;
  program: string | null;
  attendance_percentage: number;
  total_classes: number;
  classes_attended: number;
}
export interface AtRiskStudentListResponse {
  items: AtRiskStudentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}