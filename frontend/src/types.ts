export const STUDENT_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'leave', 'half_day'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export const STUDENT_SORT_OPTIONS = ['name', 'roll_number', 'class_name', 'created_at'] as const;
export type StudentSortBy = typeof STUDENT_SORT_OPTIONS[number];
export const CLASS_SECTION_SORT_OPTIONS = ['class_name', 'section', 'academic_year'] as const;
export type ClassSectionSortBy = typeof CLASS_SECTION_SORT_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export interface StudentResponse {
  id: string;
  name: string;
  roll_number: string;
  class_name: string;
  section: string;
  date_of_birth: string | null;
  parent_contact: string | null;
  status: StudentStatus;
  created_at: string;
  updated_at: string;
}
export interface StudentCreate {
  name: string;
  roll_number: string;
  class_name: string;
  section: string;
  date_of_birth?: string | null;
  parent_contact?: string | null;
  status?: StudentStatus;
}
export interface StudentUpdate {
  name?: string;
  roll_number?: string;
  class_name?: string;
  section?: string;
  date_of_birth?: string | null;
  parent_contact?: string | null;
  status?: StudentStatus;
}
export interface StudentListParams {
  search?: string;
  class_name?: string;
  section?: string;
  status?: StudentStatus;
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
export interface ClassSectionResponse {
  id: string;
  class_name: string;
  section: string;
  strength: number;
  room_number: string | null;
  teacher_id: string | null;
  teacher_name: string | null;
  academic_year: string;
  created_at: string;
  updated_at: string;
}
export interface ClassSectionCreate {
  class_name: string;
  section: string;
  strength?: number;
  room_number?: string | null;
  teacher_id?: string | null;
  academic_year: string;
}
export interface ClassSectionUpdate {
  class_name?: string;
  section?: string;
  strength?: number;
  room_number?: string | null;
  teacher_id?: string | null;
  academic_year?: string;
}
export interface ClassSectionListParams {
  class_name?: string;
  section?: string;
  academic_year?: string;
  teacher_id?: string;
  sort_by?: ClassSectionSortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface ClassSectionListResponse {
  items: ClassSectionResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ClassSectionStudentsResponse {
  items: StudentResponse[];
  total: number;
}
export interface TeacherResponse {
  id: string;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  phone: string | null;
  status: StudentStatus;
  assigned_classes_count: number;
  created_at: string;
  updated_at: string;
}
export interface TeacherCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  status?: StudentStatus;
}
export interface TeacherUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string | null;
  status?: StudentStatus;
}
export interface TeacherListParams {
  search?: string;
  status?: StudentStatus;
  page?: number;
  page_size?: number;
}
export interface TeacherListResponse {
  items: TeacherResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AttendanceResponse {
  id: string;
  student_id: string;
  student_name: string;
  student_roll_number: string;
  class_section_id: string;
  class_name: string;
  section: string;
  date: string;
  status: AttendanceStatus;
  remarks: string | null;
  submitted_at: string;
  created_at: string;
  updated_at: string;
}
export interface AttendanceCreate {
  student_id: string;
  class_section_id: string;
  date: string;
  status: AttendanceStatus;
  remarks?: string | null;
}
export interface AttendanceUpdate {
  status: AttendanceStatus;
  remarks?: string | null;
  correction_reason: string;
}
export interface AttendanceListParams {
  class_section_id?: string;
  student_id?: string;
  date?: string;
  date_from?: string;
  date_to?: string;
  status?: AttendanceStatus;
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
  remarks?: string | null;
}
export interface BulkAttendanceCreate {
  class_section_id: string;
  date: string;
  class_remarks?: string | null;
  records: BulkAttendanceRecord[];
}
export interface BulkAttendanceResponse {
  message: string;
  records_created: number;
  records_updated: number;
}
export interface AttendanceSummary {
  total_students: number;
  total_present: number;
  total_absent: number;
  total_leave: number;
  total_half_day: number;
  attendance_percentage: number;
  date_range: { from: string; to: string; };
}
export interface DashboardStats {
  total_students: number;
  total_teachers: number;
  total_class_sections: number;
  today_attendance_percentage: number | null;
  today_present: number;
  today_absent: number;
  classes_submitted_today: number;
  classes_pending_today: number;
}
export interface RecentAttendanceItem {
  class_section_id: string;
  class_name: string;
  section: string;
  date: string;
  present_count: number;
  absent_count: number;
  total_count: number;
  submitted_at: string;
}
export interface RecentAttendanceResponse {
  items: RecentAttendanceItem[];
}