export const GENDER_OPTIONS = ['Male', 'Female', 'Other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const ENROLLMENT_STATUS_OPTIONS = ['Prospective', 'Enrolled', 'Active', 'Inactive', 'Graduated', 'Transferred'] as const;
export type EnrollmentStatus = typeof ENROLLMENT_STATUS_OPTIONS[number];
export const RELATIONSHIP_OPTIONS = ['Mother', 'Father', 'Guardian', 'Grandparent', 'Other'] as const;
export type Relationship = typeof RELATIONSHIP_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['Present', 'Absent', 'Late', 'Leave'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export const SORT_BY_OPTIONS = ['last_name', 'first_name', 'student_id', 'created_at'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export const REPORT_FORMAT_OPTIONS = ['json', 'csv'] as const;
export type ReportFormat = typeof REPORT_FORMAT_OPTIONS[number];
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
  grade_level: string | null;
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
  grade_level?: string | null;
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
  grade_level?: string | null;
  notes?: string | null;
}
export interface StudentListParams {
  search?: string;
  enrollment_status?: EnrollmentStatus;
  class_id?: string;
  grade_level?: string;
  sort_by?: SortBy;
  order?: Order;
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
  grade_level: string;
  academic_year: string;
  teacher_name: string | null;
  room_number: string | null;
  capacity: number | null;
  is_active: boolean;
  enrolled_count: number;
  created_at: string;
  updated_at: string;
}
export interface ClassCreate {
  name: string;
  grade_level: string;
  academic_year: string;
  teacher_name?: string | null;
  room_number?: string | null;
  capacity?: number | null;
  is_active?: boolean;
}
export interface ClassUpdate {
  name?: string;
  grade_level?: string;
  academic_year?: string;
  teacher_name?: string | null;
  room_number?: string | null;
  capacity?: number | null;
  is_active?: boolean;
}
export interface ClassListParams {
  academic_year?: string;
  grade_level?: string;
  is_active?: boolean;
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
  enrollment_date: string;
  withdrawal_date: string | null;
  notes: string | null;
  student_name: string;
  class_name: string;
  created_at: string;
  updated_at: string;
}
export interface EnrollmentCreate {
  student_id: string;
  class_id: string;
  academic_year: string;
  status: EnrollmentStatus;
  enrollment_date: string;
  notes?: string | null;
}
export interface EnrollmentUpdate {
  class_id?: string;
  status?: EnrollmentStatus;
  withdrawal_date?: string | null;
  notes?: string | null;
}
export interface EnrollmentListParams {
  student_id?: string;
  class_id?: string;
  academic_year?: string;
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
  class_id: string;
  date: string;
  status: AttendanceStatus;
  notes: string | null;
  recorded_by: string | null;
  student_name: string;
  class_name: string;
  created_at: string;
  updated_at: string;
}
export interface AttendanceCreate {
  student_id: string;
  class_id: string;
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
  class_id?: string;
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
export interface BulkAttendanceRecord {
  student_id: string;
  status: AttendanceStatus;
  notes?: string | null;
}
export interface BulkAttendanceCreate {
  class_id: string;
  date: string;
  recorded_by?: string | null;
  records: BulkAttendanceRecord[];
}
export interface BulkAttendanceResponse {
  created_count: number;
  records: Attendance[];
}
export interface DashboardStats {
  total_students: number;
  active_students: number;
  total_classes: number;
  today_attendance_rate: number;
  today_present: number;
  today_absent: number;
  today_late: number;
  today_leave: number;
  classes_without_attendance: number;
}
export interface ClassAttendanceSummary {
  class_id: string;
  class_name: string;
  grade_level: string;
  total_students: number;
  present: number;
  absent: number;
  late: number;
  leave: number;
  attendance_rate: number;
  attendance_recorded: boolean;
}
export interface AttendanceReportByClass {
  class_id: string;
  class_name: string;
  attendance_rate: number;
  total_present: number;
  total_absent: number;
}
export interface ChronicAbsentee {
  student_id: string;
  student_name: string;
  class_name: string;
  absence_count: number;
  absence_rate: number;
}
export interface AttendanceReport {
  date_from: string;
  date_to: string;
  total_days: number;
  overall_attendance_rate: number;
  by_class: AttendanceReportByClass[];
  chronic_absentees: ChronicAbsentee[];
}
export interface AttendanceReportParams {
  class_id?: string;
  date_from: string;
  date_to: string;
  format?: ReportFormat;
}
export interface AttendanceSummaryParams {
  date?: string;
  class_id?: string;
}