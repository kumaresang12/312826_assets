export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface RegisterRequest {
  email: string;
  password: string;
}
export interface LoginRequest {
  email: string;
  password: string;
}
export interface RefreshTokenRequest {
  refresh_token: string;
}
export const ROLE_OPTIONS = ['STUDENT', 'ADMIN'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export interface UserResponse {
  id?: string;
  email?: string;
  role?: Role;
  email_verified?: boolean;
  created_at?: string;
}
export interface AuthTokenResponse {
  access_token?: string;
  refresh_token?: string;
  token_type?: string;
  expires_in?: number;
  user?: UserResponse;
}
export const GENDER_OPTIONS = ['MALE', 'FEMALE', 'NON_BINARY', 'PREFER_NOT_TO_SAY'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export interface StudentProfileRequest {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  gender?: Gender;
  phone_number?: string;
  address_line_1?: string;
  address_line_2?: string | null;
  city?: string;
  state_province?: string;
  postal_code?: string;
  country?: string;
}
export const PROFILE_STATUS_OPTIONS = ['DRAFT', 'PENDING_REVIEW', 'APPROVED', 'REJECTED'] as const;
export type ProfileStatus = typeof PROFILE_STATUS_OPTIONS[number];
export interface StudentProfileResponse {
  id?: string;
  user_id?: string;
  student_id?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  date_of_birth?: string;
  gender?: Gender;
  phone_number?: string;
  address_line_1?: string;
  address_line_2?: string | null;
  city?: string;
  state_province?: string;
  postal_code?: string;
  country?: string;
  status?: ProfileStatus;
  rejection_reason?: string | null;
  submitted_at?: string | null;
  reviewed_at?: string | null;
  reviewed_by?: string | null;
  created_at?: string;
  updated_at?: string;
}
export interface ProfileStatusResponse {
  status?: ProfileStatus;
  rejection_reason?: string | null;
  submitted_at?: string | null;
  reviewed_at?: string | null;
}
export interface ProfileListResponse {
  items?: StudentProfileResponse[];
  total?: number;
  page?: number;
  page_size?: number;
  total_pages?: number;
}
export interface RejectProfileRequest {
  rejection_reason: string;
}
export const ACTION_TYPE_OPTIONS = ['APPROVE', 'REJECT', 'VIEW'] as const;
export type ActionType = typeof ACTION_TYPE_OPTIONS[number];
export interface AuditLogResponse {
  id?: string;
  admin_id?: string;
  admin_email?: string;
  profile_id?: string;
  student_name?: string;
  action_type?: ActionType;
  details?: string | null;
  created_at?: string;
}
export interface AuditLogListResponse {
  items?: AuditLogResponse[];
  total?: number;
  page?: number;
  page_size?: number;
  total_pages?: number;
}
export interface DashboardStatsResponse {
  total_profiles?: number;
  pending_review?: number;
  approved_today?: number;
  rejected_today?: number;
  avg_review_time_hours?: number | null;
}
export interface ProfileListParams {
  status?: string;
  search?: string;
  submitted_from?: string;
  submitted_to?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface AuditLogListParams {
  action_type?: string;
  profile_id?: string;
  from_date?: string;
  to_date?: string;
  page?: number;
  page_size?: number;
}