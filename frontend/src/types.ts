export const GENDER_OPTIONS = ['Male', 'Female', 'Other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const ENROLLMENT_STATUS_OPTIONS = ['Prospective', 'Enrolled', 'Active', 'Inactive', 'Graduated', 'Transferred'] as const;
export type EnrollmentStatus = typeof ENROLLMENT_STATUS_OPTIONS[number];
export const RELATIONSHIP_OPTIONS = ['Mother', 'Father', 'Guardian', 'Grandparent', 'Other'] as const;
export type Relationship = typeof RELATIONSHIP_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['Present', 'Absent', 'Late', 'Leave'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export interface Student {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  email: string | null;
  phone: string | null;
  address: string | null;
  enrollment_status: EnrollmentStatus;
  grade_level: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface StudentCreate {
  student_id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  enrollment_status: EnrollmentStatus;
  grade_level: string;
  notes?: string | null;
}
export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  gender?: Gender;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  enrollment_status?: EnrollmentStatus;
  grade_level?: string;
  notes?: string | null;
}
export interface StudentListParams {
  search?: string;
  enrollment_status?: EnrollmentStatus;
  class_id?: string;
  grade_level?: string;
  sort_by?: 'last_name' | 'first_name' | 'student_id' | 'created_at';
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
export interface Guardian {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  relationship: Relationship;
  email: string | null;
  phone: string;
  is_primary: boolean;
  is_emergency_contact: boolean;
  created_at: string;
  updated_at: string;
}
export interface GuardianCreate {
  first_name: string;
  last_name: string;
  relationship: Relationship;
  email?: string | null;
  phone: string;
  is_primary?: boolean;
  is_emergency_contact?: boolean;
}
export interface GuardianUpdate {
  first_name?: string;
  last_name?: string;
  relationship?: Relationship;
  email?: string | null;
  phone?: string;
  is_primary?: boolean;
  is_emergency_contact?: boolean;
}
export interface Class {
  id: string;
  name: string;
  code: string;
  grade_level: string;
  academic_year: string;
  teacher_name: string | null;
  room: string | null;
  capacity: number;
  enrolled_count: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface ClassCreate {
  name: string;
  code: string;
  grade_level: string;
  academic_year: string;
  teacher_name?: string | null;
  room?: string | null;
  capacity: number;
  is_active?: boolean;
}
export interface ClassUpdate {
  name?: string;
  grade_level?: string;
  teacher_name?: string | null;
  room?: string | null;
  capacity?: number;
  is_active?: boolean;
}
export interface ClassListParams {
  academic_year?: string;
  grade_level?: string;
  search?: string;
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
export interface Enrollment {
  id: string;
  student_id: string;
  class_id: string;
  academic_year: string;
  status: EnrollmentStatus;
  enrolled_date: string;
  withdrawn_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface EnrollmentWithStudent {
  id: string;
  student_id: string;
  class_id: string;
  academic_year: string;
  status: EnrollmentStatus;
  enrolled_date: string;
  student_name: string;
  student_code: string;
  grade_level: string;
}
export interface EnrollmentCreate {
  student_id: string;
  class_id: string;
  academic_year: string;
  status: EnrollmentStatus;
  enrolled_date: string;
  notes?: string | null;
}
export interface EnrollmentUpdate {
  class_id?: string;
  status?: EnrollmentStatus;
  withdrawn_date?: string | null;
  notes?: string | null;
}
export interface EnrollmentListParams {
  student_id?: string;
  class_id?: string;
  status?: EnrollmentStatus;
  academic_year?: string;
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
  class_id: string;
  date: string;
  status: AttendanceStatus;
  notes: string | null;
  marked_by: string | null;
  student_name: string;
  created_at: string;
  updated_at: string;
}
export interface AttendanceCreate {
  student_id: string;
  class_id: string;
  date: string;
  status: AttendanceStatus;
  notes?: string | null;
  marked_by?: string | null;
}
export interface AttendanceUpdate {
  status?: AttendanceStatus;
  notes?: string | null;
}
export interface BulkAttendanceRecord {
  student_id: string;
  status: AttendanceStatus;
  notes?: string | null;
}
export interface BulkAttendanceCreate {
  class_id: string;
  date: string;
  marked_by?: string | null;
  records: BulkAttendanceRecord[];
}
export interface BulkAttendanceResponse {
  created_count: number;
  records: Attendance[];
}
export interface AttendanceListParams {
  class_id?: string;
  student_id?: string;
  date?: string;
  date_from?: string;
  date_to?: string;
  status?: AttendanceStatus;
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
export interface ClassAttendanceSummary {
  class_id: string;
  class_name: string;
  present: number;
  absent: number;
  late: number;
  leave: number;
  rate: number;
}
export interface AttendanceSummary {
  total_students: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  leave_count: number;
  attendance_rate: number;
  by_class: ClassAttendanceSummary[];
}
export interface StudentStatusCount {
  status: string;
  count: number;
}
export interface DashboardStats {
  total_students: number;
  active_students: number;
  total_classes: number;
  active_classes: number;
  today_attendance_rate: number;
  students_by_status: StudentStatusCount[];
  recent_enrollments: number;
  chronic_absentees: number;
}
export interface AbsentStudent {
  student_id: string;
  student_name: string;
  class_name: string;
}
export interface TodayAttendance {
  date: string;
  total_expected: number;
  marked_count: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  leave_count: number;
  attendance_rate: number;
  absent_students: AbsentStudent[];
  late_students: AbsentStudent[];
}
export interface EnrollmentByStatus {
  status: string;
  count: number;
}
export interface EnrollmentByClass {
  class_id: string;
  class_name: string;
  enrolled: number;
  capacity: number;
  fill_rate: number;
}
export interface EnrollmentReport {
  academic_year: string;
  generated_at: string;
  total_enrollments: number;
  by_status: EnrollmentByStatus[];
  by_class: EnrollmentByClass[];
}
export interface AttendanceByDay {
  date: string;
  present: number;
  absent: number;
  late: number;
  leave: number;
  rate: number;
}
export interface ChronicAbsentee {
  student_id: string;
  student_name: string;
  absence_count: number;
  absence_rate: number;
}
export interface AttendanceReport {
  date_from: string;
  date_to: string;
  generated_at: string;
  total_records: number;
  overall_rate: number;
  by_day: AttendanceByDay[];
  chronic_absentees: ChronicAbsentee[];
}
export interface AttendanceReportParams {
  class_id?: string;
  student_id?: string;
  date_from: string;
  date_to: string;
  format?: 'json' | 'csv';
}
export interface EnrollmentReportParams {
  academic_year?: string;
  class_id?: string;
  format?: 'json' | 'csv';
}