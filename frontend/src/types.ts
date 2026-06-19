export const ROLE_OPTIONS = ['student', 'teacher', 'administrator'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const USER_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];
export const SESSION_STATUS_OPTIONS = ['scheduled', 'active', 'completed', 'cancelled'] as const;
export type SessionStatus = typeof SESSION_STATUS_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'excused'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export const VERIFICATION_METHOD_OPTIONS = ['facial', 'manual', 'geofence'] as const;
export type VerificationMethod = typeof VERIFICATION_METHOD_OPTIONS[number];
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
  access_token: string;
  token_type: string;
  user: UserResponse;
}
export interface UserCreateRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role: Role;
  student_id?: string | null;
  department?: string | null;
}
export interface UserUpdateRequest {
  first_name?: string;
  last_name?: string;
  status?: UserStatus;
  department?: string | null;
}
export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: Role;
  status: UserStatus;
  student_id: string | null;
  department: string | null;
  has_face_registered: boolean;
  created_at: string;
  updated_at: string;
}
export interface UserListParams {
  role?: Role;
  status?: UserStatus;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface UserListResponse {
  items: UserResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface SessionCreateRequest {
  name: string;
  description?: string | null;
  teacher_id: string;
  geofence_id: string;
  scheduled_start: string;
  scheduled_end: string;
  late_threshold_minutes?: number;
}
export interface SessionUpdateRequest {
  name?: string;
  description?: string | null;
  status?: SessionStatus;
  scheduled_start?: string;
  scheduled_end?: string;
  late_threshold_minutes?: number;
}
export interface SessionResponse {
  id: string;
  name: string;
  description: string | null;
  teacher_id: string;
  teacher_name: string;
  geofence_id: string;
  geofence_name: string;
  status: SessionStatus;
  scheduled_start: string;
  scheduled_end: string;
  late_threshold_minutes: number;
  attendance_count: number;
  created_at: string;
  updated_at: string;
}
export interface SessionListParams {
  teacher_id?: string;
  status?: SessionStatus;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}
export interface SessionListResponse {
  items: SessionResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AttendanceCreateRequest {
  session_id: string;
  user_id: string;
  status: AttendanceStatus;
  verification_method: VerificationMethod;
  face_confidence_score?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  notes?: string | null;
}
export interface AttendanceUpdateRequest {
  status?: AttendanceStatus;
  notes?: string | null;
}
export interface AttendanceResponse {
  id: string;
  session_id: string;
  session_name: string;
  user_id: string;
  user_name: string;
  status: AttendanceStatus;
  verification_method: VerificationMethod;
  face_confidence_score: number | null;
  latitude: number | null;
  longitude: number | null;
  is_within_geofence: boolean | null;
  notes: string | null;
  marked_at: string;
  created_at: string;
  updated_at: string;
}
export interface AttendanceListParams {
  session_id?: string;
  user_id?: string;
  status?: AttendanceStatus;
  verification_method?: VerificationMethod;
  date_from?: string;
  date_to?: string;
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
export interface GeofenceCreateRequest {
  name: string;
  description?: string | null;
  latitude: number;
  longitude: number;
  radius_meters?: number;
  is_active?: boolean;
}
export interface GeofenceUpdateRequest {
  name?: string;
  description?: string | null;
  latitude?: number;
  longitude?: number;
  radius_meters?: number;
  is_active?: boolean;
}
export interface GeofenceResponse {
  id: string;
  name: string;
  description: string | null;
  latitude: number;
  longitude: number;
  radius_meters: number;
  is_active: boolean;
  session_count: number;
  created_at: string;
  updated_at: string;
}
export interface GeofenceListParams {
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface GeofenceListResponse {
  items: GeofenceResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStatsResponse {
  total_sessions: number;
  total_attendance_records: number;
  attendance_rate: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  excused_count: number;
  facial_verifications: number;
  manual_verifications: number;
  geofence_verifications: number;
  active_users: number;
  active_geofences: number;
}
export interface DashboardStatsParams {
  user_id?: string;
  date_from?: string;
  date_to?: string;
}