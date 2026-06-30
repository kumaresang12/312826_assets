export const PROFILE_STATUS_OPTIONS = ['pending', 'complete', 'suspended'] as const;
export type ProfileStatus = typeof PROFILE_STATUS_OPTIONS[number];
export const USER_STATUS_OPTIONS = ['pending_verification', 'verified', 'suspended'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];
export const EDUCATION_LEVEL_OPTIONS = ['high_school', 'undergraduate', 'graduate', 'postgraduate', 'other'] as const;
export type EducationLevel = typeof EDUCATION_LEVEL_OPTIONS[number];
export const LEARNING_PREFERENCE_OPTIONS = ['visual', 'auditory', 'reading', 'kinesthetic'] as const;
export type LearningPreference = typeof LEARNING_PREFERENCE_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}
export interface MessageResponse {
  message: string;
}
export interface RegisterRequest {
  email: string;
  password: string;
  confirm_password: string;
}
export interface VerifyEmailRequest {
  email: string;
  otp_code: string;
}
export interface ResendOtpRequest {
  email: string;
}
export interface LoginRequest {
  email: string;
  password: string;
}
export interface LogoutRequest {
  session_token: string;
}
export interface LoginResponse {
  user_id: string;
  session_token: string;
  expires_at: string;
  profile_id: string | null;
  profile_status: ProfileStatus | null;
}
export interface VerificationResponse {
  verified: boolean;
  user_id: string;
  message?: string;
}
export interface UserResponse {
  id: string;
  email: string;
  status: UserStatus;
  created_at: string;
  verified_at: string | null;
}
export interface CreateProfileRequest {
  user_id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  phone_number?: string | null;
  country: string;
  region?: string | null;
}
export interface UpdateProfileRequest {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  phone_number?: string | null;
  country?: string;
  region?: string | null;
}
export interface CompleteProfileRequest {
  education_level: EducationLevel;
  field_of_study: string;
  school_name?: string | null;
  grade_level?: string | null;
  gpa?: number | null;
  learning_preferences?: LearningPreference[] | null;
  email_notifications?: boolean;
  sms_notifications?: boolean;
  marketing_consent?: boolean;
  terms_accepted: boolean;
}
export interface ProfileResponse {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  phone_number: string | null;
  country: string;
  region: string | null;
  status: ProfileStatus;
  education_level: EducationLevel | null;
  field_of_study: string | null;
  terms_accepted: boolean;
  created_at: string;
  updated_at: string;
}
export interface ProfileListResponse {
  items: ProfileResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface ProfileListParams {
  search?: string;
  status?: ProfileStatus;
  country?: string;
  education_level?: EducationLevel;
  sort_by?: 'created_at' | 'last_name' | 'email';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface EducationBackgroundResponse {
  id: string;
  profile_id: string;
  school_name: string | null;
  grade_level: string | null;
  gpa: number | null;
  program: string | null;
  education_level: EducationLevel;
  field_of_study: string;
  created_at: string;
  updated_at: string;
}
export interface UpdateEducationRequest {
  school_name?: string | null;
  grade_level?: string | null;
  gpa?: number | null;
  program?: string | null;
  education_level?: EducationLevel;
  field_of_study?: string;
}
export interface NotificationPreferencesResponse {
  id: string;
  profile_id: string;
  email_notifications: boolean;
  sms_notifications: boolean;
  marketing_consent: boolean;
  created_at: string;
  updated_at: string;
}
export interface UpdatePreferencesRequest {
  email_notifications?: boolean;
  sms_notifications?: boolean;
  marketing_consent?: boolean;
}
export interface DashboardStatsResponse {
  total_users: number;
  verified_users: number;
  complete_profiles: number;
  pending_profiles: number;
  registrations_today?: number;
  registrations_this_week?: number;
}