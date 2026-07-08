export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export const ROLE_OPTIONS = ['ADMIN', 'TEACHER'] as const;
export type Role = typeof ROLE_OPTIONS[number];

export const STATUS_OPTIONS = ['ACTIVE', 'INACTIVE'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const ATTENDANCE_STATUS_OPTIONS = ['PRESENT', 'ABSENT'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];

export const FORMAT_OPTIONS = ['json', 'csv'] as const;
export type Format = typeof FORMAT_OPTIONS[number];

export interface User {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: Role;
  status: Status;
  phone: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateUserRequest {
  first_name: string;
  last_name: string;
  email: string;
  role: Role;
  password: string;
  phone?: string;
}

export interface UpdateUserRequest {
  first_name?: string;
  last_name?: string;
  email?: string;
  status?: Status;
  phone?: string;
}

export interface Class {
  id: string;
  name: string;
  grade: string;
  section: string | null;
  teacher_id: string;
  teacher_name: string;
  student_count: number;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateClassRequest {
  name: string;
  grade: string;
  section?: string;
  teacher_id: string;
  description?: string;
}

export interface UpdateClassRequest {
  name?: string;
  grade?: string;
  section?: string;
  teacher_id?: string;
  description?: string;
}

export interface Student {
  id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  class_id: string;
  class_name: string;
  grade: string;
  date_of_birth: string | null;
  parent_email: string | null;
  parent_phone: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateStudentRequest {
  first_name: string;
  last_name: string;
  class_id: string;
  date_of_birth?: string;
  parent_email?: string;
  parent_phone?: string;
}

export interface UpdateStudentRequest {
  first_name?: string;
  last_name?: string;
  class_id?: string;
  date_of_birth?: string;
  parent_email?: string;
  parent_phone?: string;
}

export interface AttendanceRecord {
  id: string;
  student_id: string;
  student_name: string;
  class_id: string;
  class_name: string;
  date: string;
  status: AttendanceStatus;
  marked_by: string;
  marked_by_name: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateAttendanceRequest {
  student_id: string;
  date: string;
  status: AttendanceStatus;
  marked_by: string;
  notes?: string;
}

export interface UpdateAttendanceRequest {
  status?: AttendanceStatus;
  notes?: string;
}

export interface BulkAttendanceRequest {
  class_id: string;
  date: string;
  marked_by: string;
  records: Array<{
    student_id: string;
    status: AttendanceStatus;
    notes?: string;
  }>;
}

export interface DailyReport {
  date: string;
  summary: {
    total_students?: number;
    present_count?: number;
    absent_count?: number;
    attendance_rate?: number;
  };
  class_reports: Array<{
    class_id?: string;
    class_name?: string;
    teacher_name?: string;
    total_students?: number;
    present_count?: number;
    absent_count?: number;
    attendance_rate?: number;
  }>;
}

export interface SummaryReport {
  date_from: string;
  date_to: string;
  summary: {
    total_school_days?: number;
    total_students?: number;
    average_attendance_rate?: number;
  };
  student_summaries: Array<{
    student_id?: string;
    student_name?: string;
    class_name?: string;
    total_days?: number;
    present_days?: number;
    absent_days?: number;
    attendance_rate?: number;
  }>;
}

export interface UserListParams {
  role?: Role;
  status?: Status;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface UserListResponse {
  users: User[];
  total: number;
  page: number;
  page_size: number;
}

export interface ClassListParams {
  teacher_id?: string;
  grade?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ClassListResponse {
  classes: Class[];
  total: number;
  page: number;
  page_size: number;
}

export interface StudentListParams {
  class_id?: string;
  grade?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface StudentListResponse {
  students: Student[];
  total: number;
  page: number;
  page_size: number;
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
  records: AttendanceRecord[];
  total: number;
  page: number;
  page_size: number;
}

export interface BulkAttendanceResponse {
  created_count: number;
  updated_count: number;
  records: AttendanceRecord[];
}