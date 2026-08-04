export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface AuthResponse {
  user: UserResponse;
  token: string;
}

export interface DashboardStats {
  total_classes: number;
  present_today: number;
  absent_today: number;
  average_percentage: number;
}

export interface ClassRequest {
  name: string;
  section?: string;
  teacher_id?: string;
  max_students?: number;
}

export interface ClassResponse {
  id: string;
  name: string;
  section?: string;
  teacher_id?: string;
  teacher_name?: string;
  max_students: number;
  current_students: number;
  created_at: string;
  updated_at: string;
}

export const STATUS_OPTIONS = ['active', 'inactive'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export interface StudentRequest {
  name: string;
  roll_number: string;
  class_id: string;
  email?: string;
  phone?: string;
  status?: Status;
}

export interface StudentResponse {
  id: string;
  name: string;
  roll_number: string;
  class_id: string;
  class_name?: string;
  email?: string;
  phone?: string;
  status: Status;
  attendance_percentage: number;
  created_at: string;
  updated_at: string;
}

export const SORT_BY_OPTIONS = ['name', 'roll_number', 'attendance_percentage'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export interface StudentListParams {
  search?: string;
  class_id?: string;
  status?: Status;
  page?: number;
  page_size?: number;
  sort_by?: SortBy;
  order?: Order;
}

export interface StudentListResponse {
  data: StudentResponse[];
  pagination: {
    page: number;
    page_size: number;
    total_count: number;
    total_pages: number;
  };
}

export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];

export interface AttendanceRequest {
  class_id: string;
  date: string;
  notes?: string;
  records: {
    student_id: string;
    status: AttendanceStatus;
  }[];
}

export interface AttendanceResponse {
  id: string;
  student_id: string;
  student_name?: string;
  roll_number?: string;
  class_id: string;
  class_name?: string;
  date: string;
  status: AttendanceStatus;
  notes?: string;
  marked_by?: string;
  marked_by_name?: string;
  created_at: string;
  updated_at: string;
}

export interface ReportResponse {
  summary: {
    total_students: number;
    total_days: number;
    average_attendance: number;
    present_count?: number;
    absent_count?: number;
  };
  data: {
    student_id: string;
    student_name: string;
    roll_number?: string;
    present_days: number;
    absent_days: number;
    percentage: number;
  }[];
}

export const ROLE_OPTIONS = ['admin', 'teacher'] as const;
export type Role = typeof ROLE_OPTIONS[number];

export interface UserRequest {
  name: string;
  email: string;
  password?: string;
  role: Role;
  phone?: string;
}

export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: Role;
  phone?: string;
  last_login?: string;
  created_at: string;
  updated_at: string;
}

export interface SettingsRequest {
  attendance_deadline?: string;
  default_class_size?: number;
  academic_year?: string;
  school_name?: string;
}

export interface SettingsResponse {
  id: string;
  attendance_deadline: string;
  default_class_size: number;
  academic_year: string;
  school_name?: string;
  updated_at: string;
}

export const REPORT_TYPE_OPTIONS = ['summary', 'detailed'] as const;
export type ReportType = typeof REPORT_TYPE_OPTIONS[number];

export const FORMAT_OPTIONS = ['csv', 'pdf'] as const;
export type Format = typeof FORMAT_OPTIONS[number];