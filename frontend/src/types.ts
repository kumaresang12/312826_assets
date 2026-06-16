export const STUDENT_STATUS_OPTIONS = ['active', 'inactive', 'graduated', 'suspended'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const COURSE_STATUS_OPTIONS = ['active', 'inactive', 'completed'] as const;
export type CourseStatus = typeof COURSE_STATUS_OPTIONS[number];
export const SEMESTER_OPTIONS = ['fall', 'spring', 'summer'] as const;
export type Semester = typeof SEMESTER_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'excused', 'sick'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export interface StudentResponse {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  date_of_birth: string;
  address?: string;
  program?: string;
  status: StudentStatus;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  attendance_percentage?: number;
  created_at: string;
  updated_at: string;
}
export interface StudentCreateRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  date_of_birth: string;
  address?: string;
  program?: string;
  status?: StudentStatus;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
}
export interface StudentUpdateRequest {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  date_of_birth?: string;
  address?: string;
  program?: string;
  status?: StudentStatus;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
}
export interface StudentListParams {
  search?: string;
  status?: StudentStatus;
  program?: string;
  sort_by?: 'last_name' | 'first_name' | 'student_id' | 'created_at';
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
export interface CourseResponse {
  id: string;
  course_code: string;
  name: string;
  description?: string;
  department: string;
  instructor_name?: string;
  semester: Semester;
  year: number;
  credits?: number;
  max_students?: number;
  enrolled_count?: number;
  status: CourseStatus;
  created_at: string;
  updated_at: string;
}
export interface CourseCreateRequest {
  course_code: string;
  name: string;
  description?: string;
  department: string;
  instructor_name?: string;
  semester: Semester;
  year: number;
  credits?: number;
  max_students?: number;
  status?: CourseStatus;
}
export interface CourseUpdateRequest {
  name?: string;
  description?: string;
  department?: string;
  instructor_name?: string;
  semester?: Semester;
  year?: number;
  credits?: number;
  max_students?: number;
  status?: CourseStatus;
}
export interface CourseListParams {
  search?: string;
  department?: string;
  semester?: Semester;
  status?: CourseStatus;
  sort_by?: 'course_code' | 'name' | 'created_at';
  order?: 'asc' | 'desc';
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
  student_name?: string;
  student_number?: string;
  course_id: string;
  course_code?: string;
  course_name?: string;
  attendance_percentage?: number;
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
  student_name?: string;
  student_number?: string;
  course_id: string;
  course_code?: string;
  course_name?: string;
  date: string;
  status: AttendanceStatus;
  notes?: string;
  created_at: string;
  updated_at: string;
}
export interface AttendanceCreateRequest {
  student_id: string;
  course_id: string;
  date: string;
  status: AttendanceStatus;
  notes?: string;
}
export interface AttendanceUpdateRequest {
  status?: AttendanceStatus;
  notes?: string;
}
export interface AttendanceListParams {
  course_id?: string;
  student_id?: string;
  status?: AttendanceStatus;
  date_from?: string;
  date_to?: string;
  sort_by?: 'date' | 'student_name' | 'course_code';
  order?: 'asc' | 'desc';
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
  notes?: string;
}
export interface BulkAttendanceRequest {
  course_id: string;
  date: string;
  records: BulkAttendanceRecord[];
}
export interface BulkAttendanceResponse {
  created_count: number;
  updated_count: number;
  records: AttendanceResponse[];
}
export interface DashboardStatsResponse {
  total_students: number;
  active_students: number;
  total_courses: number;
  active_courses: number;
  overall_attendance_rate: number;
  at_risk_student_count: number;
  today_attendance_count: number;
  today_present_count: number;
  today_absent_count: number;
}
export interface AtRiskStudentResponse {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  email: string;
  program?: string;
  attendance_percentage: number;
  total_classes: number;
  classes_attended: number;
}
export interface AtRiskStudentListParams {
  threshold?: number;
  page?: number;
  page_size?: number;
}
export interface AtRiskStudentListResponse {
  items: AtRiskStudentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}