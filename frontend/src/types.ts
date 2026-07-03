export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface StudentResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  date_of_birth: string | null;
  student_id: string;
  program: string | null;
  year_of_study: number | null;
  gpa: number | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  country: string | null;
  profile_picture_url: string | null;
  email_verified: boolean;
  profile_completion_percentage: number;
  status: 'active' | 'inactive' | 'pending_verification';
  created_at: string;
  updated_at: string;
}

export interface StudentUpdateRequest {
  first_name?: string;
  last_name?: string;
  phone?: string | null;
  date_of_birth?: string | null;
  program?: string | null;
  year_of_study?: number | null;
  gpa?: number | null;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  country?: string | null;
}

export interface OnboardingStepResponse {
  id: string;
  student_id: string;
  step_name: string;
  step_description: string;
  step_order: number;
  is_completed: boolean;
  is_required: boolean;
  completion_data: Record<string, unknown> | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuditLogResponse {
  id: string;
  student_id: string | null;
  action: 'login' | 'register' | 'profile_update' | 'password_change' | 'email_verify' | 'password_reset';
  resource_type: string;
  resource_id: string | null;
  ip_address: string;
  user_agent: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
}

export interface RegisterStudentRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
}

export interface LoginStudentRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  student: StudentResponse;
  expires_at: string;
}

export interface VerifyEmailRequest {
  token: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  new_password: string;
}

export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
}

export interface OnboardingStepsResponse {
  steps: OnboardingStepResponse[];
  completion_percentage: number;
}

export interface CompleteOnboardingStepRequest {
  student_id: string;
  completion_data?: Record<string, unknown> | null;
}

export interface AuditLogsResponse {
  logs: AuditLogResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AuditLogListParams {
  student_id?: string;
  action?: 'login' | 'register' | 'profile_update' | 'password_change' | 'email_verify' | 'password_reset';
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}

export interface HealthResponse {
  status: string;
}

export interface ProfilePictureResponse {
  profile_picture_url: string;
}

export const STATUS_OPTIONS = ['active', 'inactive', 'pending_verification'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const ACTION_OPTIONS = ['login', 'register', 'profile_update', 'password_change', 'email_verify', 'password_reset'] as const;
export type Action = typeof ACTION_OPTIONS[number];