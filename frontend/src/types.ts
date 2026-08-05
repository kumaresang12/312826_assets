export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: UserResponse;
  token: string;
  expires_at?: string;
}

export interface UserRequest {
  email: string;
  password?: string;
  name: string;
  role: 'admin' | 'teacher';
  phone?: string;
  is_active?: boolean;
}

export interface UserResponse {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'teacher';
  phone: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ClassRequest {
  name: string;
  grade: string;
  section: string;
  teacher_id?: string;
  room_number?: string;
  capacity?: number;
}

export interface ClassResponse {
  id: string;
  name: string;
  grade: string;
  section: string;
  teacher_id: string | null;
  teacher_name: string | null;
  room_number: string | null;
  capacity: number | null;
  student_count: number;
  created_at: string;
  updated_at: string;
}

export interface StudentRequest {
  name: string;
  roll_number: string;
  class_id: string;
  email?: string;
  phone?: string;
  parent_name?: string;
  parent_phone?: string;
  address?: string;
  date_of_birth?: string;
}

export interface StudentResponse {
  id: string;
  name: string;
  roll_number: string;
  class_id: string;
  class_name: string;
  email: string | null;
  phone: string | null;
  parent_name: string | null;
  parent_phone: string | null;
  address: string | null;
  date_of_birth: string | null;
  attendance_percentage: number;
  total_days: number;
  present_days: number;
  created_at: string;
  updated_at: string;
}

export interface StudentListParams {
  search?: string;
  class_id?: string;
  grade?: string;
  sort_by?: 'name' | 'roll_number' | 'attendance_percentage' | 'created_at';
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

export interface AttendanceRecord {
  student_id: string;
  status: 'present' | 'absent' | 'leave';
  notes?: string;
}

export interface AttendanceRequest {
  class_id: string;
  date: string;
  records: AttendanceRecord[];
}

export interface AttendanceResponse {
  message: string;
  created_count: number;
  updated_count: number;
  records?: AttendanceRecordResponse[];
}

export interface AttendanceRecordResponse {
  id: string;
  student_id: string;
  student_name: string;
  student_roll_number: string;
  class_id: string;
  class_name: string;
  date: string;
  status: 'present' | 'absent' | 'leave';
  notes: string | null;
  marked_by: string | null;
  marked_by_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface AttendanceListParams {
  class_id?: string;
  student_id?: string;
  date_from?: string;
  date_to?: string;
  status?: 'present' | 'absent' | 'leave';
  page?: number;
  page_size?: number;
}

export interface AttendanceListResponse {
  items: AttendanceRecordResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardStatsParams {
  class_id?: string;
  date?: string;
}

export interface DashboardStats {
  total_students: number;
  present_today: number;
  absent_today: number;
  on_leave_today: number;
  attendance_percentage: number;
  recent_attendance?: AttendanceRecordResponse[];
}

export interface AttendanceTrendsParams {
  class_id?: string;
  days?: number;
}

export interface AttendanceTrends {
  daily_stats: {
    date: string;
    present: number;
    absent: number;
    leave: number;
    percentage: number;
  }[];
  distribution: {
    present: number;
    absent: number;
    leave: number;
  };
}

export interface AttendanceReportParams {
  class_id?: string;
  date_from: string;
  date_to: string;
}

export interface AttendanceReport {
  summary: {
    total_days: number;
    total_students: number;
    overall_percentage: number;
    present_total?: number;
    absent_total?: number;
    leave_total?: number;
  };
  class_stats: {
    class_id: string;
    class_name: string;
    student_count: number;
    attendance_percentage: number;
    present_days?: number;
    total_possible_days?: number;
  }[];
  student_stats: {
    student_id: string;
    student_name: string;
    roll_number?: string;
    class_name: string;
    attendance_percentage: number;
    present_days: number;
    absent_days: number;
    leave_days: number;
    total_days: number;
  }[];
}

export interface ExportRequest {
  format: 'pdf' | 'excel';
  class_id?: string;
  date_from: string;
  date_to: string;
}

export interface ExportResponse {
  download_url: string;
  filename: string;
  expires_at: string;
}

export interface UpdateAttendanceRequest {
  status: 'present' | 'absent' | 'leave';
  notes?: string;
}

export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'leave'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];

export const USER_ROLE_OPTIONS = ['admin', 'teacher'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];

export const SORT_BY_OPTIONS = ['name', 'roll_number', 'attendance_percentage', 'created_at'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export const EXPORT_FORMAT_OPTIONS = ['pdf', 'excel'] as const;
export type ExportFormat = typeof EXPORT_FORMAT_OPTIONS[number];