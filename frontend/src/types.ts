export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface RegisterRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  phone?: string | null;
  student_id: string;
}
export interface RegisterResponse {
  id: string;
  email: string;
  message: string;
}
export interface VerifyEmailRequest {
  token: string;
}
export interface VerifyEmailResponse {
  message: string;
  verified: boolean;
}
export interface ResendVerificationRequest {
  email: string;
}
export interface LoginRequest {
  email: string;
  password: string;
}
export interface LoginResponse {
  message: string;
  student: StudentProfile;
}
export interface MessageResponse {
  message: string;
}
export interface SessionResponse {
  authenticated: boolean;
  student: StudentProfile;
  expires_at?: string;
}
export interface StudentProfile {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  student_id: string;
  email_verified: boolean;
  account_status: AccountStatus;
  created_at: string;
  updated_at: string;
}
export const ACCOUNT_STATUS_OPTIONS = ['active', 'locked', 'pending_verification'] as const;
export type AccountStatus = typeof ACCOUNT_STATUS_OPTIONS[number];
export interface UpdateProfileRequest {
  first_name?: string;
  last_name?: string;
  phone?: string | null;
  student_id?: string;
}
export interface ProfileExistsResponse {
  exists: boolean;
}
export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
}
export interface LoginHistoryResponse {
  items: LoginAttempt[];
  total: number;
  page: number;
  page_size: number;
}
export interface LoginAttempt {
  id: string;
  student_id: string;
  ip_address: string;
  user_agent: string | null;
  success: boolean;
  failure_reason: FailureReason | null;
  attempted_at: string;
}
export const FAILURE_REASON_OPTIONS = ['invalid_credentials', 'account_locked', 'email_not_verified'] as const;
export type FailureReason = typeof FAILURE_REASON_OPTIONS[number];
export interface LoginHistoryParams {
  page?: number;
  page_size?: number;
}