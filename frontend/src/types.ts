export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface LoginResponse {
  user: UserResponse;
  token: string;
}

export interface DashboardStatsResponse {
  total_students: number;
  total_classes: number;
  attendance_rate: number;
  recent_attendance: AttendanceResponse[];
}

export interface ClassResponse {
  id: string;
  name: string;
  grade: string;
  teacher_id: string;
  teacher_name: string;
  student_count: number;
  created_at: string;
  updated_at: string;
}

export interface ClassListResponse {
  items: ClassResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CreateClassRequest {
  name: string;
  grade: string;
  teacher_id: string;
}

export interface UpdateClassRequest {
  name?: string;
  grade?: string;
  teacher_id?: string;
}

export interface StudentResponse {
  id: string;
  first_name: string;
  last_name: string;
  student_number: string;
  email: string;
  class_id: string;
  class_name: string;
  grade: string;
  status: StudentStatus;
  attendance_rate: number;
  created_at: string;
  updated_at: string;
}

export interface StudentListResponse {
  items: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CreateStudentRequest {
  first_name: string;
  last_name: string;
  student_number: string;
  email: string;
  class_id: string;
  status?: StudentStatus;
}

export interface UpdateStudentRequest {
  first_name?: string;
  last_name?: string;
  email?: string;
  class_id?: string;
  status?: StudentStatus;
}

export interface AttendanceResponse {
  id: string;
  student_id: string;
  student_name: string;
  class_id: string;
  class_name: string;
  date: string;
  status: AttendanceStatus;
  marked_by: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface AttendanceListResponse {
  items: AttendanceResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface MarkAttendanceRequest {
  class_id: string;
  date: string;
  attendance_records: {
    student_id: string;
    status: AttendanceStatus;
    notes?: string | null;
  }[];
}

export interface AttendanceSummaryResponse {
  summary_stats: {
    total_students: number;
    total_days: number;
    overall_attendance_rate: number;
  };
  student_summaries: {
    student_id: string;
    student_name: string;
    present_days: number;
    absent_days: number;
    late_days: number;
    attendance_rate: number;
  }[];
}

export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  status: UserStatus;
  created_at: string;
  updated_at: string;
}

export interface UserListResponse {
  items: UserResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CreateUserRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  status?: UserStatus;
}

export interface UpdateUserRequest {
  email?: string;
  first_name?: string;
  last_name?: string;
  role?: UserRole;
  status?: UserStatus;
}

export const STUDENT_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];

export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];

export const USER_ROLE_OPTIONS = ['teacher', 'admin'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];

export const USER_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];

export const DATE_RANGE_OPTIONS = ['today', 'week', 'month'] as const;
export type DateRange = typeof DATE_RANGE_OPTIONS[number];

export interface ClassListParams {
  teacher_id?: string;
  grade?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface StudentListParams {
  class_id?: string;
  search?: string;
  grade?: string;
  status?: StudentStatus;
  page?: number;
  page_size?: number;
}

export interface AttendanceListParams {
  class_id?: string;
  student_id?: string;
  date_from?: string;
  date_to?: string;
  status?: AttendanceStatus;
  page?: number;
  page_size?: number;
}

export interface UserListParams {
  role?: UserRole;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface DashboardStatsParams {
  user_id?: string;
  date_range?: DateRange;
}

export interface AttendanceSummaryParams {
  class_id?: string;
  date_from?: string;
  date_to?: string;
  format?: 'json' | 'csv';
}