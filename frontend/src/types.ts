export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface UserRegistrationRequest {
  email: string;
  password: string;
  full_name: string;
  date_of_birth: string;
  phone_number?: string | null;
  program_interest?: string | null;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface EmailVerificationRequest {
  token: string;
}

export interface ResendVerificationRequest {
  email: string;
}

export interface PasswordResetRequest {
  email: string;
}

export interface PasswordResetConfirmRequest {
  token: string;
  password: string;
}

export interface UserUpdateRequest {
  full_name?: string;
  phone_number?: string | null;
  program_interest?: string | null;
}

export interface PhoneOTPRequest {
  phone_number: string;
  method: 'sms' | 'voice';
}

export interface PhoneOTPVerificationRequest {
  phone_number: string;
  otp_code: string;
}

export interface UserResponse {
  id: string;
  email: string;
  full_name: string;
  date_of_birth: string;
  phone_number: string | null;
  student_id: string | null;
  program_interest: string | null;
  email_verified: boolean;
  phone_verified: boolean;
  profile_complete: boolean;
  access_tier: number;
  created_at: string;
  updated_at: string;
}

export interface LoginResponse {
  token: string;
  user: UserResponse;
  expires_in: number;
}

export interface VerificationResponse {
  success: boolean;
  message: string;
  new_tier?: number | null;
}

export interface MessageResponse {
  message: string;
}

export interface OTPResponse {
  message: string;
  expires_in: number;
  attempts_remaining: number;
}

export interface ProgramResponse {
  id: string;
  name: string;
  description: string;
  category: 'undergraduate' | 'graduate' | 'certificate' | 'continuing_education';
  duration_months: number;
  active: boolean;
}

export interface ProgressResponse {
  completion_percentage: number;
  access_tier: number;
  steps: {
    email_verified: boolean;
    phone_verified: boolean;
    profile_complete: boolean;
    student_id_assigned: boolean;
  };
  next_steps: string[];
}

export interface DashboardStatsResponse {
  total_registrations: number;
  email_verified_count: number;
  phone_verified_count: number;
  profile_complete_count: number;
  completion_rates: {
    email_verification: number;
    phone_verification: number;
    profile_completion: number;
  };
}

export const METHOD_OPTIONS = ['sms', 'voice'] as const;
export type Method = typeof METHOD_OPTIONS[number];

export const CATEGORY_OPTIONS = ['undergraduate', 'graduate', 'certificate', 'continuing_education'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];