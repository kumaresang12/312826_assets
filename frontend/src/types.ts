export interface ClassResponse {
  id: string;
  name: string;
  section: string;
  academic_year: string;
  student_count: number;
  created_at: string;
  updated_at: string;
}
export interface ClassCreate {
  name: string;
  section: string;
  academic_year: string;
}
export interface ClassUpdate {
  name?: string;
  section?: string;
  academic_year?: string;
}
export interface StudentResponse {
  id: string;
  name: string;
  roll_number: string;
  class_id: string;
  class_name: string;
  email: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface StudentCreate {
  name: string;
  roll_number: string;
  class_id: string;
  email?: string | null;
}
export interface StudentUpdate {
  name?: string;
  roll_number?: string;
  email?: string | null;
  is_active?: boolean;
}
export interface StudentListResponse {
  items: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export const RECORD_STATUS_OPTIONS = ['draft', 'submitted'] as const;
export type RecordStatus = typeof RECORD_STATUS_OPTIONS[number];
export interface AttendanceRecordItem {
  student_id: string;
  student_name?: string;
  roll_number?: string;
  status: AttendanceStatus;
}
export interface AttendanceCreate {
  class_id: string;
  date: string;
  records: AttendanceRecordItem[];
}
export interface AttendanceUpdate {
  records: AttendanceRecordItem[];
}
export interface AttendanceResponse {
  id: string;
  class_id: string;
  class_name: string;
  date: string;
  records: AttendanceRecordItem[];
  status: RecordStatus;
  present_count: number;
  absent_count: number;
  total_count: number;
  is_editable: boolean;
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface AttendanceListResponse {
  items: AttendanceResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AttendanceDraftCreate {
  date: string;
  records: AttendanceRecordItem[];
}
export interface AttendanceDraftResponse {
  id: string;
  class_id: string;
  date: string;
  records: AttendanceRecordItem[];
  last_saved_at: string;
}
export const ACTION_TYPE_OPTIONS = ['CREATE', 'EDIT'] as const;
export type ActionType = typeof ACTION_TYPE_OPTIONS[number];
export interface AuditLogResponse {
  id: string;
  attendance_id: string;
  action_type: ActionType;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown>;
  created_at: string;
}
export interface RecentAttendance {
  class_id: string;
  class_name: string;
  date: string;
  present_count: number;
  absent_count: number;
  status: RecordStatus;
}
export interface DashboardStats {
  total_classes: number;
  total_students: number;
  attendance_today: number;
  pending_attendance_today: number;
  average_attendance_rate: number;
  recent_attendance: RecentAttendance[];
}
export interface ClassListParams {
  academic_year?: string;
  search?: string;
  sort_by?: 'name' | 'section' | 'student_count' | 'created_at';
  order?: 'asc' | 'desc';
}
export interface StudentListParams {
  class_id?: string;
  is_active?: boolean;
  search?: string;
  sort_by?: 'roll_number' | 'name' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AttendanceListParams {
  class_id?: string;
  date_from?: string;
  date_to?: string;
  status?: RecordStatus;
  sort_by?: 'date' | 'class_name' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}