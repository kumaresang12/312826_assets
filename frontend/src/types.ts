export const ENROLLMENT_STATUS_OPTIONS = ['Prospective', 'Enrolled', 'Active', 'Inactive', 'Graduated', 'Transferred'] as const;
export type EnrollmentStatus = typeof ENROLLMENT_STATUS_OPTIONS[number];
export const GENDER_OPTIONS = ['Male', 'Female', 'Other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const RELATIONSHIP_OPTIONS = ['Mother', 'Father', 'Guardian', 'Grandparent', 'Other'] as const;
export type Relationship = typeof RELATIONSHIP_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['Present', 'Absent', 'Late', 'Leave'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export const ACTION_OPTIONS = ['created', 'updated', 'deleted'] as const;
export type Action = typeof ACTION_OPTIONS[number];
export interface Student {
  id: string;
  student_id_number?: string;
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
  student_id_number?: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  email?: string;
  phone?: string;
  address?: string;
  enrollment_status: EnrollmentStatus;
  grade_level: string;
  notes?: string;
}
export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  gender?: Gender;
  email?: string;
  phone?: string;
  address?: string;
  enrollment_status?: EnrollmentStatus;
  grade_level?: string;
  notes?: string;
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
  email?: string;
  phone: string;
  is_primary?: boolean;
  is_emergency_contact?: boolean;
}
export interface GuardianUpdate {
  first_name?: string;
  last_name?: string;
  relationship?: Relationship;
  email?: string;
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
  capacity: number;
  enrolled_count: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface ClassCreate {
  name: string;
  grade_level: string;
  academic_year: string;
  teacher_name?: string;
  room_number?: string;
  capacity: number;
  is_active?: boolean;
}
export interface ClassUpdate {
  name?: string;
  grade_level?: string;
  academic_year?: string;
  teacher_name?: string;
  room_number?: string;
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
  enrollment_date: string;
  withdrawal_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface EnrollmentCreate {
  student_id: string;
  class_id: string;
  academic_year: string;
  status: EnrollmentStatus;
  enrollment_date: string;
  notes?: string;
}
export interface EnrollmentUpdate {
  class_id?: string;
  status?: EnrollmentStatus;
  withdrawal_date?: string;
  notes?: string;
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
export interface EnrollmentWithStudent {
  id: string;
  student_id: string;
  student_name: string;
  student_id_number: string;
  class_id: string;
  status: EnrollmentStatus;
  enrollment_date: string;
}
export interface Attendance {
  id: string;
  student_id: string;
  class_id: string;
  date: string;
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
  status: AttendanceStatus;
  notes?: string;
  recorded_by?: string;
}
export interface AttendanceUpdate {
  status?: AttendanceStatus;
  notes?: string;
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
export interface BulkAttendanceRecord {
  student_id: string;
  status: AttendanceStatus;
  notes?: string;
}
export interface BulkAttendanceCreate {
  class_id: string;
  date: string;
  recorded_by?: string;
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
  todays_attendance_rate: number;
  absent_today: number;
  late_today: number;
  pending_enrollments: number;
}
export interface ClassAttendanceSummary {
  class_id: string;
  class_name: string;
  total_students: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  leave_count: number;
  attendance_rate: number;
}
export interface ActivityLog {
  id: string;
  action: Action;
  entity_type: string;
  entity_id: string;
  description: string;
  performed_by: string | null;
  created_at: string;
}