export const STUDENT_STATUS_OPTIONS = ['active', 'inactive', 'graduated', 'suspended'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const GRADE_LEVEL_OPTIONS = ['freshman', 'sophomore', 'junior', 'senior'] as const;
export type GradeLevel = typeof GRADE_LEVEL_OPTIONS[number];
export const COURSE_STATUS_OPTIONS = ['active', 'inactive', 'completed'] as const;
export type CourseStatus = typeof COURSE_STATUS_OPTIONS[number];
export const SEMESTER_OPTIONS = ['fall', 'spring', 'summer'] as const;
export type Semester = typeof SEMESTER_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'excused'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export const ENROLLMENT_STATUS_OPTIONS = ['enrolled', 'withdrawn', 'completed'] as const;
export type EnrollmentStatus = typeof ENROLLMENT_STATUS_OPTIONS[number];
export interface StudentResponse {
  id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  date_of_birth: string;
  grade_level: GradeLevel;
  status: StudentStatus;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  enrollment_date: string;
  created_at: string;
  updated_at: string;
}
export interface StudentCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  date_of_birth: string;
  grade_level: GradeLevel;
  status?: StudentStatus;
  address?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
}
export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string | null;
  date_of_birth?: string;
  grade_level?: GradeLevel;
  status?: StudentStatus;
  address?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
}
export interface StudentListParams {
  search?: string;
  status?: StudentStatus;
  grade_level?: GradeLevel;
  sort_by?: 'last_name' | 'first_name' | 'student_id' | 'enrollment_date' | 'created_at';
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
  credits: number;
  semester: Semester;
  academic_year: string;
  instructor_name: string;
  max_capacity: number;
  enrolled_count: number;
  schedule: string | null;
  location: string | null;
  status: CourseStatus;
  created_at: string;
  updated_at: string;
}
export interface CourseCreate {
  course_code: string;
  course_name: string;
  description?: string | null;
  credits: number;
  semester: Semester;
  academic_year?: string;
  instructor_name: string;
  max_capacity?: number;
  schedule?: string | null;
  location?: string | null;
  status?: CourseStatus;
}
export interface CourseUpdate {
  course_name?: string;
  description?: string | null;
  credits?: number;
  semester?: Semester;
  academic_year?: string;
  instructor_name?: string;
  max_capacity?: number;
  schedule?: string | null;
  location?: string | null;
  status?: CourseStatus;
}
export interface CourseListParams {
  search?: string;
  semester?: Semester;
  status?: CourseStatus;
  sort_by?: 'course_name' | 'course_code' | 'start_date' | 'created_at';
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
export interface AttendanceResponse {
  id: string;
  student_id: string;
  student_name: string;
  course_id: string;
  course_name: string;
  attendance_date: string;
  status: AttendanceStatus;
  check_in_time: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface AttendanceCreate {
  student_id: string;
  course_id: string;
  attendance_date: string;
  status: AttendanceStatus;
  check_in_time?: string | null;
  notes?: string | null;
}
export interface AttendanceUpdate {
  status?: AttendanceStatus;
  check_in_time?: string | null;
  notes?: string | null;
}
export interface AttendanceListParams {
  student_id?: string;
  course_id?: string;
  status?: AttendanceStatus;
  date_from?: string;
  date_to?: string;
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
export interface EnrollmentResponse {
  id: string;
  student_id: string;
  student_name: string;
  course_id: string;
  course_name: string;
  status: EnrollmentStatus;
  enrollment_date: string;
  created_at: string;
  updated_at: string;
}
export interface EnrollmentCreate {
  student_id: string;
  course_id: string;
  status?: EnrollmentStatus;
}
export interface EnrollmentUpdate {
  status?: EnrollmentStatus;
}
export interface EnrollmentListParams {
  student_id?: string;
  course_id?: string;
  status?: EnrollmentStatus;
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
export interface DashboardStats {
  total_students: number;
  active_students: number;
  total_courses: number;
  active_courses: number;
  today_attendance_rate: number;
  week_attendance_rate: number;
  at_risk_student_count: number;
  total_enrollments: number;
}
export interface AtRiskStudent {
  student_id: string;
  student_number: string;
  student_name: string;
  grade_level: GradeLevel;
  attendance_percentage: number;
  absences_count: number;
}
export interface AtRiskStudentsResponse {
  items: AtRiskStudent[];
  total: number;
}