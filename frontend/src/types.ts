export const STUDENT_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const CLASS_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type ClassStatus = typeof CLASS_STATUS_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'excused'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export const ROSTER_ATTENDANCE_STATUS_OPTIONS = ['not_marked', 'present', 'absent', 'late', 'excused'] as const;
export type RosterAttendanceStatus = typeof ROSTER_ATTENDANCE_STATUS_OPTIONS[number];
export const ABSENT_STATUS_OPTIONS = ['absent', 'excused'] as const;
export type AbsentStatus = typeof ABSENT_STATUS_OPTIONS[number];
export interface StudentResponse {
  id: string;
  first_name: string;
  last_name: string;
  student_number: string;
  email: string | null;
  grade_level: string | null;
  status: StudentStatus;
  created_at: string;
  updated_at: string;
}
export interface StudentCreate {
  first_name: string;
  last_name: string;
  student_number: string;
  email?: string;
  grade_level?: string;
  status?: StudentStatus;
}
export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  grade_level?: string;
  status?: StudentStatus;
}
export interface StudentListParams {
  search?: string;
  class_id?: string;
  status?: StudentStatus;
  sort_by?: 'first_name' | 'last_name' | 'student_number' | 'created_at';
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
export interface ClassResponse {
  id: string;
  name: string;
  class_code: string;
  description: string | null;
  room_number: string | null;
  schedule: string | null;
  status: ClassStatus;
  student_count: number;
  created_at: string;
  updated_at: string;
}
export interface ClassCreate {
  name: string;
  class_code: string;
  description?: string;
  room_number?: string;
  schedule?: string;
  status?: ClassStatus;
}
export interface ClassUpdate {
  name?: string;
  description?: string;
  room_number?: string;
  schedule?: string;
  status?: ClassStatus;
}
export interface ClassListParams {
  search?: string;
  status?: ClassStatus;
  sort_by?: 'name' | 'class_code' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ClassListResponse {
  items: ClassResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface EnrollmentCreate {
  student_id: string;
}
export interface EnrollmentResponse {
  id: string;
  class_id: string;
  student_id: string;
  enrolled_at: string;
}
export interface AttendanceSummary {
  total_students: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  not_marked: number;
}
export interface RosterStudentResponse {
  student_id: string;
  first_name: string;
  last_name: string;
  student_number: string;
  attendance_status: RosterAttendanceStatus;
  check_in_time: string | null;
  check_out_time: string | null;
  attendance_record_id: string | null;
}
export interface ClassRosterResponse {
  class_id: string;
  class_name: string;
  date: string;
  students: RosterStudentResponse[];
  summary: AttendanceSummary;
}
export interface CheckInRequest {
  student_id: string;
  class_id: string;
  notes?: string;
}
export interface CheckOutRequest {
  student_id: string;
  class_id: string;
  notes?: string;
}
export interface MarkAbsentRequest {
  student_id: string;
  class_id: string;
  date?: string;
  status?: AbsentStatus;
  reason?: string;
}
export interface AttendanceRecordResponse {
  id: string;
  student_id: string;
  class_id: string;
  student_name: string;
  class_name: string;
  date: string;
  status: AttendanceStatus;
  check_in_time: string | null;
  check_out_time: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface AttendanceRecordUpdate {
  status?: AttendanceStatus;
  check_in_time?: string;
  check_out_time?: string;
  notes?: string;
  edit_reason?: string;
}
export interface AttendanceRecordListParams {
  class_id?: string;
  student_id?: string;
  date?: string;
  start_date?: string;
  end_date?: string;
  status?: AttendanceStatus;
  sort_by?: 'date' | 'check_in_time' | 'student_name';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AttendanceRecordListResponse {
  items: AttendanceRecordResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AttendanceHistoryParams {
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}
export interface ClassSummary {
  class_id: string;
  class_name: string;
  class_code: string;
  total_students: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  attendance_rate: number;
}
export interface DashboardSummaryResponse {
  date: string;
  total_students: number;
  total_present: number;
  total_absent: number;
  total_late: number;
  total_excused: number;
  attendance_rate: number;
  classes_summary: ClassSummary[];
  recent_activity: AttendanceRecordResponse[];
}
export interface DashboardParams {
  date?: string;
  class_id?: string;
}