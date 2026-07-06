export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface StudentCreateRequest {
  student_id: string;
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  phone: string | null;
  grade: string | null;
}

export interface StudentUpdateRequest {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string | null;
  grade?: string | null;
  status?: 'active' | 'inactive';
}

export const STATUS_OPTIONS = ['active', 'inactive'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const CHECKIN_STATUS_OPTIONS = ['checked_in', 'checked_out'] as const;
export type CheckinStatus = typeof CHECKIN_STATUS_OPTIONS[number];

export const SORT_BY_STUDENT_OPTIONS = ['first_name', 'last_name', 'student_id', 'created_at'] as const;
export type SortByStudent = typeof SORT_BY_STUDENT_OPTIONS[number];

export const SORT_BY_CHECKIN_OPTIONS = ['checkin_time', 'student_name'] as const;
export type SortByCheckin = typeof SORT_BY_CHECKIN_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export interface StudentResponse {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  grade: string | null;
  status: Status;
  created_at: string;
  updated_at: string;
}

export interface CheckinResponse {
  id: string;
  student_id: string;
  student_name: string;
  checkin_time: string;
  checkout_time: string | null;
  location: string | null;
  status: CheckinStatus;
  duration_minutes: number | null;
  created_at: string;
  updated_at: string;
}

export interface StudentListParams {
  search?: string;
  status?: Status;
  sort_by?: SortByStudent;
  order?: Order;
  page?: number;
  page_size?: number;
}

export interface StudentListResponse {
  data: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CheckinListParams {
  student_id?: string;
  date_from?: string;
  date_to?: string;
  status?: CheckinStatus;
  sort_by?: SortByCheckin;
  order?: Order;
  page?: number;
  page_size?: number;
}

export interface CheckinListResponse {
  data: CheckinResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DashboardStats {
  current_checked_in: number;
  total_today: number;
  total_students: number;
  average_session_duration?: number;
}

export interface CurrentStatusResponse {
  student: StudentResponse;
  checkin_time: string;
  duration_minutes: number;
}

export interface LoginRequest {
  student_id: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  student: StudentResponse;
}

export interface CheckinRequest {
  student_id: string;
  location?: string;
}

export interface HealthResponse {
  status: string;
}