export const STUDENT_STATUS_OPTIONS = ['active', 'inactive', 'graduated', 'suspended'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const COURSE_STATUS_OPTIONS = ['active', 'inactive', 'completed'] as const;
export type CourseStatus = typeof COURSE_STATUS_OPTIONS[number];
export const SEMESTER_OPTIONS = ['fall', 'spring', 'summer'] as const;
export type Semester = typeof SEMESTER_OPTIONS[number];
export const ENROLLMENT_STATUS_OPTIONS = ['enrolled', 'dropped', 'completed'] as const;
export type EnrollmentStatus = typeof ENROLLMENT_STATUS_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'excused', 'sick'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export interface Student {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  date_of_birth: string;
  status: StudentStatus;
  program: string;
  enrollment_date: string;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  address: string | null;
  attendance_percentage: number | null;
  created_at: string;
  updated_at: string;
}
export interface StudentCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  date_of_birth: string;
  status: StudentStatus;
  program: string;
  enrollment_date: string;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  address?: string | null;
}
export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string | null;
  date_of_birth?: string;
  status?: StudentStatus;
  program?: string;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  address?: string | null;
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
  items: Student[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface Course {
  id: string;
  course_code: string;
  name: string;
  description: string | null;
  department: string;
  credits: number;
  semester: Semester;
  year: number;
  instructor_name: string;
  max_enrollment: number;
  current_enrollment: number;
  status: CourseStatus;
  schedule: string | null;
  location: string | null;
  created_at: string;
  updated_at: string;
}
export interface CourseCreate {
  course_code: string;
  name: string;
  description?: string | null;
  department: string;
  credits: number;
  semester: Semester;
  year: number;
  instructor_name: string;
  max_enrollment: number;
  status: CourseStatus;
  schedule?: string | null;
  location?: string | null;
}
export interface CourseUpdate {
  name?: string;
  description?: string | null;
  department?: string;
  credits?: number;
  semester?: Semester;
  year?: number;
  instructor_name?: string;
  max_enrollment?: number;
  status?: CourseStatus;
  schedule?: string | null;
  location?: string | null;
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
  items: Course[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface Enrollment {
  id: string;
  student_id: string;
  course_id: string;
  status: EnrollmentStatus;
  enrollment_date: string;
  grade: string | null;
  student_name: string;
  course_name: string;
  created_at: string;
  updated_at: string;
}
export interface EnrollmentCreate {
  student_id: string;
  course_id: string;
  status: EnrollmentStatus;
  enrollment_date: string;
  grade?: string | null;
}
export interface EnrollmentUpdate {
  status?: EnrollmentStatus;
  grade?: string | null;
}
export interface EnrollmentListParams {
  student_id?: string;
  course_id?: string;
  status?: EnrollmentStatus;
  page?: number;
  page_size?: number;
}
export interface EnrollmentListResponse {
  items: Enrollment[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface Attendance {
  id: string;
  student_id: string;
  course_id: string;
  date: string;
  status: AttendanceStatus;
  notes: string | null;
  recorded_by: string | null;
  student_name: string;
  course_name: string;
  created_at: string;
  updated_at: string;
}
export interface AttendanceCreate {
  student_id: string;
  course_id: string;
  date: string;
  status: AttendanceStatus;
  notes?: string | null;
  recorded_by?: string | null;
}
export interface AttendanceUpdate {
  status?: AttendanceStatus;
  notes?: string | null;
}
export interface AttendanceListParams {
  student_id?: string;
  course_id?: string;
  status?: AttendanceStatus;
  date_from?: string;
  date_to?: string;
  sort_by?: 'date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AttendanceListResponse {
  items: Attendance[];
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
  date: string;
  recorded_by?: string | null;
  records: BulkAttendanceRecord[];
}
export interface BulkAttendanceResponse {
  created_count: number;
  records: Attendance[];
}
export interface AttendanceByStatus {
  present: number;
  absent: number;
  late: number;
  excused: number;
  sick: number;
}
export interface DashboardStats {
  total_students: number;
  active_students: number;
  total_courses: number;
  active_courses: number;
  overall_attendance_rate: number;
  at_risk_student_count: number;
  todays_attendance_count: number;
  attendance_by_status: AttendanceByStatus;
}
export interface AtRiskStudent {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  email: string;
  program: string;
  attendance_percentage: number;
  total_classes: number;
  classes_attended: number;
  status: StudentStatus;
}
export interface AtRiskStudentListParams {
  threshold?: number;
  page?: number;
  page_size?: number;
}
export interface AtRiskStudentListResponse {
  items: AtRiskStudent[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}