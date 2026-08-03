export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export const ROLE_OPTIONS = ['Admin', 'Teacher', 'Viewer'] as const;
export type Role = typeof ROLE_OPTIONS[number];

export const STATUS_OPTIONS = ['Present', 'Absent', 'Leave', 'Sick Leave', 'Half-day'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: Role;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateUserRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role: Role;
  is_active?: boolean;
}

export interface UpdateUserRequest {
  email?: string;
  first_name?: string;
  last_name?: string;
  role?: Role;
  is_active?: boolean;
}

export interface UserListResponse {
  users: UserResponse[];
  pagination: PaginationInfo;
}

export interface UserListParams {
  role?: Role;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface AuthResponse {
  user: UserResponse;
  token: string;
}

export interface ClassResponse {
  id: string;
  name: string;
  grade: string;
  section: string;
  teacher_id: string;
  teacher_name?: string;
  student_count: number;
  created_at: string;
  updated_at: string;
}

export interface CreateClassRequest {
  name: string;
  grade: string;
  section: string;
  teacher_id: string;
}

export interface UpdateClassRequest {
  name?: string;
  grade?: string;
  section?: string;
  teacher_id?: string;
}

export interface ClassListResponse {
  classes: ClassResponse[];
  pagination: PaginationInfo;
}

export interface ClassListParams {
  search?: string;
  page?: number;
  page_size?: number;
}

export interface StudentResponse {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  class_id: string;
  class_name?: string;
  roll_number: string;
  email: string | null;
  phone: string | null;
  is_active: boolean;
  attendance_percentage?: number;
  created_at: string;
  updated_at: string;
}

export interface CreateStudentRequest {
  student_id: string;
  first_name: string;
  last_name: string;
  class_id: string;
  roll_number: string;
  email?: string | null;
  phone?: string | null;
  is_active?: boolean;
}

export interface UpdateStudentRequest {
  first_name?: string;
  last_name?: string;
  class_id?: string;
  roll_number?: string;
  email?: string | null;
  phone?: string | null;
  is_active?: boolean;
}

export interface StudentListResponse {
  students: StudentResponse[];
  pagination: PaginationInfo;
}

export interface StudentListParams {
  class_id?: string;
  section?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface AttendanceResponse {
  id: string;
  student_id: string;
  student_name?: string;
  class_id: string;
  class_name?: string;
  date: string;
  status: Status;
  remarks: string | null;
  marked_by: string;
  marked_by_name?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateAttendanceRequest {
  student_id: string;
  class_id: string;
  date: string;
  status: Status;
  remarks?: string | null;
  marked_by: string;
}

export interface UpdateAttendanceRequest {
  status?: Status;
  remarks?: string | null;
}

export interface AttendanceListResponse {
  attendance_records: AttendanceResponse[];
  pagination: PaginationInfo;
}

export interface AttendanceListParams {
  class_id?: string;
  student_id?: string;
  date_from?: string;
  date_to?: string;
  status?: Status;
  page?: number;
  page_size?: number;
}

export interface BulkUploadResponse {
  job_id: string;
  status: 'processing' | 'completed' | 'failed';
  total_records: number;
  valid_records: number;
  invalid_records: number;
  error_details: Record<string, unknown>[] | null;
}

export interface DashboardStatsResponse {
  total_students: number;
  total_classes: number;
  today_attendance_rate: number;
  pending_uploads: number;
  recent_activity: Record<string, unknown>[];
}

export interface AttendanceSummaryResponse {
  class_summaries: Array<{
    class_id: string;
    class_name: string;
    total_students: number;
    average_attendance: number;
  }>;
  date_range: {
    start_date: string;
    end_date: string;
  };
  total_working_days: number;
}

export interface AttendanceSummaryParams {
  class_id?: string;
  date_from?: string;
  date_to?: string;
  format?: 'json' | 'csv' | 'pdf';
}

export interface PaginationInfo {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}