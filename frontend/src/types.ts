export const USER_ROLE_OPTIONS = ['teacher', 'administrator', 'principal'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];
export const USER_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];
export const STUDENT_STATUS_OPTIONS = ['active', 'inactive', 'transferred', 'graduated'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'excused'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export const REASON_CODE_OPTIONS = ['illness', 'family_emergency', 'appointment', 'transportation', 'other'] as const;
export type ReasonCode = typeof REASON_CODE_OPTIONS[number];
export const GRADE_LEVEL_OPTIONS = ['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'] as const;
export type GradeLevel = typeof GRADE_LEVEL_OPTIONS[number];
export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  phone: string | null;
  status: UserStatus;
  created_at: string;
  updated_at: string;
}
export interface UserCreateRequest {
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  phone?: string | null;
}
export interface UserUpdateRequest {
  first_name?: string;
  last_name?: string;
  role?: UserRole;
  phone?: string | null;
  status?: UserStatus;
}
export interface UserListResponse {
  items: UserResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface UserListParams {
  search?: string;
  role?: UserRole;
  status?: UserStatus;
  sort_by?: 'name' | 'email' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface StudentResponse {
  id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  grade_level: string;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  medical_notes: string | null;
  allergies: string | null;
  status: StudentStatus;
  created_at: string;
  updated_at: string;
}
export interface StudentCreateRequest {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  grade_level: string;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  medical_notes?: string | null;
  allergies?: string | null;
}
export interface StudentUpdateRequest {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  grade_level?: string;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  medical_notes?: string | null;
  allergies?: string | null;
  status?: StudentStatus;
}
export interface StudentListResponse {
  items: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface StudentListParams {
  search?: string;
  grade_level?: string;
  status?: StudentStatus;
  sort_by?: 'last_name' | 'first_name' | 'student_number' | 'grade_level';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ClassResponse {
  id: string;
  name: string;
  grade_level: string;
  teacher_id: string;
  teacher_name: string;
  period: number | null;
  room_number: string | null;
  student_count: number;
  created_at: string;
  updated_at: string;
}
export interface ClassCreateRequest {
  name: string;
  grade_level: string;
  teacher_id: string;
  period?: number | null;
  room_number?: string | null;
  student_ids?: string[];
}
export interface ClassUpdateRequest {
  name?: string;
  grade_level?: string;
  teacher_id?: string;
  period?: number | null;
  room_number?: string | null;
  student_ids?: string[];
}
export interface ClassListResponse {
  items: ClassResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ClassListParams {
  search?: string;
  teacher_id?: string;
  grade_level?: string;
  sort_by?: 'name' | 'grade_level' | 'period';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AttendanceResponse {
  id: string;
  student_id: string;
  student_name: string;
  student_number: string;
  class_id: string;
  class_name: string;
  date: string;
  status: AttendanceStatus;
  reason_code: ReasonCode | null;
  notes: string | null;
  marked_by_id: string;
  marked_by_name: string;
  created_at: string;
  updated_at: string;
}
export interface AttendanceCreateRequest {
  student_id: string;
  class_id: string;
  date: string;
  status: AttendanceStatus;
  reason_code?: ReasonCode | null;
  notes?: string | null;
}
export interface AttendanceUpdateRequest {
  status?: AttendanceStatus;
  reason_code?: ReasonCode | null;
  notes?: string | null;
}
export interface AttendanceListResponse {
  items: AttendanceResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AttendanceListParams {
  class_id?: string;
  student_id?: string;
  date?: string;
  date_from?: string;
  date_to?: string;
  status?: AttendanceStatus;
  sort_by?: 'date' | 'student_name' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface BulkAttendanceRecord {
  student_id: string;
  status: AttendanceStatus;
  reason_code?: ReasonCode | null;
  notes?: string | null;
}
export interface BulkAttendanceCreateRequest {
  class_id: string;
  date: string;
  records: BulkAttendanceRecord[];
}
export interface BulkAttendanceCreateResponse {
  created_count: number;
  records: AttendanceResponse[];
}
export interface DashboardSummaryResponse {
  date: string;
  total_students: number;
  total_classes: number;
  attendance_rate: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  excused_count: number;
  unmarked_classes: number;
  classes_marked_today: number;
}
export interface DailyRate {
  date: string;
  attendance_rate: number;
  total_students: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
}
export interface AttendanceTrendsResponse {
  date_from: string;
  date_to: string;
  daily_rates: DailyRate[];
  average_rate: number;
}