export const STUDENT_STATUS_OPTIONS = ['active', 'inactive', 'graduated', 'suspended'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const ACADEMIC_STANDING_OPTIONS = ['good', 'probation', 'warning', 'dismissed'] as const;
export type AcademicStanding = typeof ACADEMIC_STANDING_OPTIONS[number];
export const SEMESTER_OPTIONS = ['fall', 'spring', 'summer'] as const;
export type Semester = typeof SEMESTER_OPTIONS[number];
export const COURSE_STATUS_OPTIONS = ['active', 'completed', 'cancelled'] as const;
export type CourseStatus = typeof COURSE_STATUS_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'excused'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export const GRADE_OPTIONS = ['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'F', 'W', 'I'] as const;
export type Grade = typeof GRADE_OPTIONS[number];
export const ENROLLMENT_STATUS_OPTIONS = ['enrolled', 'completed', 'dropped', 'withdrawn'] as const;
export type EnrollmentStatus = typeof ENROLLMENT_STATUS_OPTIONS[number];
export interface StudentResponse {
  id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  address: string;
  department_id: string;
  department_name: string;
  status: StudentStatus;
  academic_standing: AcademicStanding;
  gpa: number;
  enrollment_date: string;
  attendance_rate: number;
  created_at: string;
  updated_at: string;
}
export interface StudentCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  date_of_birth: string;
  address?: string;
  department_id: string;
  status?: StudentStatus;
  academic_standing?: AcademicStanding;
}
export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  date_of_birth?: string;
  address?: string;
  department_id?: string;
  status?: StudentStatus;
  academic_standing?: AcademicStanding;
  gpa?: number;
}
export interface StudentListParams {
  search?: string;
  status?: StudentStatus;
  department_id?: string;
  academic_standing?: AcademicStanding;
  sort_by?: 'last_name' | 'student_id' | 'enrollment_date' | 'gpa';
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
export interface DepartmentResponse {
  id: string;
  name: string;
  code: string;
  head_name: string;
  description: string;
  student_count: number;
  course_count: number;
  created_at: string;
  updated_at: string;
}
export interface DepartmentCreate {
  name: string;
  code: string;
  head_name?: string;
  description?: string;
}
export interface DepartmentUpdate {
  name?: string;
  code?: string;
  head_name?: string;
  description?: string;
}
export interface DepartmentListParams {
  search?: string;
  page?: number;
  page_size?: number;
}
export interface DepartmentListResponse {
  items: DepartmentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface CourseResponse {
  id: string;
  name: string;
  course_code: string;
  description: string;
  department_id: string;
  department_name: string;
  instructor_name: string;
  credits: number;
  max_students: number;
  enrolled_count: number;
  semester: Semester;
  year: number;
  status: CourseStatus;
  start_date: string;
  end_date: string;
  schedule: string;
  room: string;
  average_attendance_rate: number;
  created_at: string;
  updated_at: string;
}
export interface CourseCreate {
  name: string;
  course_code: string;
  description?: string;
  department_id: string;
  instructor_name?: string;
  credits: number;
  max_students?: number;
  semester: Semester;
  year: number;
  start_date?: string;
  end_date?: string;
  schedule?: string;
  room?: string;
}
export interface CourseUpdate {
  name?: string;
  description?: string;
  instructor_name?: string;
  credits?: number;
  max_students?: number;
  status?: CourseStatus;
  start_date?: string;
  end_date?: string;
  schedule?: string;
  room?: string;
}
export interface CourseListParams {
  search?: string;
  department_id?: string;
  semester?: Semester;
  year?: number;
  status?: CourseStatus;
  sort_by?: 'course_code' | 'name' | 'start_date';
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
  student_number: string;
  student_name: string;
  course_id: string;
  course_code: string;
  course_name: string;
  enrollment_date: string;
  grade: Grade;
  status: EnrollmentStatus;
  attendance_rate: number;
  created_at: string;
  updated_at: string;
}
export interface EnrollmentCreate {
  student_id: string;
}
export interface EnrollmentUpdate {
  grade?: Grade;
  status?: EnrollmentStatus;
}
export interface EnrollmentListParams {
  page?: number;
  page_size?: number;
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
  student_number: string;
  student_name: string;
  course_id: string;
  course_code: string;
  course_name: string;
  date: string;
  status: AttendanceStatus;
  check_in_time: string;
  notes: string;
  created_at: string;
  updated_at: string;
}
export interface AttendanceCreate {
  student_id: string;
  course_id: string;
  date: string;
  status: AttendanceStatus;
  check_in_time?: string;
  notes?: string;
}
export interface AttendanceUpdate {
  status?: AttendanceStatus;
  check_in_time?: string;
  notes?: string;
}
export interface AttendanceListParams {
  student_id?: string;
  course_id?: string;
  status?: AttendanceStatus;
  date_from?: string;
  date_to?: string;
  sort_by?: 'date' | 'student_name' | 'course_name';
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
export interface BulkAttendanceCreate {
  course_id: string;
  date: string;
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
  total_departments: number;
  overall_attendance_rate: number;
  at_risk_students_count: number;
  todays_attendance: {
    present: number;
    absent: number;
    late: number;
    excused: number;
  };
}
export interface AttendanceTrendDataPoint {
  date: string;
  present_rate: number;
  absent_rate: number;
  late_rate: number;
  excused_rate: number;
}
export interface AttendanceTrendsResponse {
  period: string;
  data_points: AttendanceTrendDataPoint[];
}
export interface AttendanceTrendsParams {
  period?: 'week' | 'month' | 'semester';
  course_id?: string;
  department_id?: string;
}
export interface AtRiskStudent {
  student_id: string;
  student_number: string;
  full_name: string;
  attendance_rate: number;
  absences_count: number;
  course_name: string;
}
export interface AtRiskStudentsResponse {
  items: AtRiskStudent[];
  total: number;
}
export interface AtRiskStudentsParams {
  course_id?: string;
  threshold?: number;
}