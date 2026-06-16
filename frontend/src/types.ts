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
  phone: string | null;
  date_of_birth: string;
  address: string | null;
  program: string;
  enrollment_date: string | null;
  status: StudentStatus;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  attendance_percentage: number;
  created_at: string;
  updated_at: string;
}
export interface StudentCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  date_of_birth: string;
  address?: string | null;
  program: string;
  enrollment_date?: string | null;
  status?: StudentStatus;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
}
export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string | null;
  date_of_birth?: string;
  address?: string | null;
  program?: string;
  status?: StudentStatus;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
}
export interface StudentListParams {
  search?: string;
  status?: StudentStatus;
  program?: string;
  sort_by?: 'last_name' | 'student_id' | 'created_at' | 'enrollment_date';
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
  course_name: string;
  description: string | null;
  department: string;
  credits: number;
  semester: Semester;
  year: number;
  instructor_name: string;
  max_students: number;
  enrolled_count: number;
  status: CourseStatus;
  created_at: string;
  updated_at: string;
}
export interface CourseCreate {
  course_code: string;
  course_name: string;
  description?: string | null;
  department: string;
  credits?: number;
  semester: Semester;
  year: number;
  instructor_name: string;
  max_students?: number;
  status?: CourseStatus;
}
export interface CourseUpdate {
  course_name?: string;
  description?: string | null;
  department?: string;
  credits?: number;
  semester?: Semester;
  year?: number;
  instructor_name?: string;
  max_students?: number;
  status?: CourseStatus;
}
export interface CourseListParams {
  search?: string;
  department?: string;
  semester?: Semester;
  status?: CourseStatus;
  sort_by?: 'course_name' | 'course_code' | 'created_at';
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
  course_id: string;
  student_name: string;
  student_code: string;
  enrolled_at: string;
}
export interface EnrollmentCreate {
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
  course_name: string;
  attendance_date: string;
  status: AttendanceStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface AttendanceCreate {
  student_id: string;
  course_id: string;
  attendance_date: string;
  status: AttendanceStatus;
  notes?: string | null;
}
export interface AttendanceUpdate {
  status?: AttendanceStatus;
  notes?: string | null;
}
export interface AttendanceListParams {
  course_id?: string;
  student_id?: string;
  date_from?: string;
  date_to?: string;
  status?: AttendanceStatus;
  sort_by?: 'attendance_date' | 'created_at';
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
  notes?: string | null;
}
export interface BulkAttendanceCreate {
  course_id: string;
  attendance_date: string;
  records: BulkAttendanceRecord[];
}
export interface BulkAttendanceResponse {
  created_count: number;
  records: AttendanceResponse[];
}
export interface DashboardStats {
  total_students: number;
  active_students: number;
  total_courses: number;
  active_courses: number;
  overall_attendance_rate: number;
  at_risk_student_count: number;
  todays_attendance_recorded: number;
  todays_attendance_pending: number;
}
export interface AtRiskStudentResponse {
  student_id: string;
  student_code: string;
  student_name: string;
  program: string;
  attendance_percentage: number;
  total_classes: number;
  classes_attended: number;
  classes_missed: number;
}
export interface AtRiskListParams {
  threshold?: number;
  page?: number;
  page_size?: number;
}
export interface AtRiskListResponse {
  items: AtRiskStudentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface CourseAttendanceSummary {
  course_id: string;
  course_code: string;
  course_name: string;
  enrolled_count: number;
  average_attendance_rate: number;
  total_sessions: number;
}