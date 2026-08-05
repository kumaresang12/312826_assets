export const SESSION_STATUS_OPTIONS = ['in_progress', 'email_verified', 'sms_verified', 'completed', 'locked'] as const;
export type SessionStatus = typeof SESSION_STATUS_OPTIONS[number];

export const CUSTOMER_STATUS_OPTIONS = ['Active', 'Inactive', 'Locked'] as const;
export type CustomerStatus = typeof CUSTOMER_STATUS_OPTIONS[number];

export const ID_GENERATION_METHOD_OPTIONS = ['sequential', 'alphanumeric'] as const;
export type IdGenerationMethod = typeof ID_GENERATION_METHOD_OPTIONS[number];

export const SORT_BY_OPTIONS = ['created_at', 'first_name', 'customer_id'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface OnboardingStartRequest {}

export interface OnboardingSessionResponse {
  id: string;
  current_step: number;
  status: SessionStatus;
  first_name: string | null;
  last_name: string | null;
  date_of_birth: string | null;
  email: string | null;
  mobile_number: string | null;
  address_line_1: string | null;
  city: string | null;
  postal_code: string | null;
  country: string | null;
  email_verified?: boolean;
  sms_verified?: boolean;
  email_otp_attempts?: number;
  sms_otp_attempts?: number;
  email_resend_count?: number;
  sms_resend_count?: number;
  locked_until: string | null;
  expires_at?: string;
  created_at: string;
  updated_at: string;
}

export interface OnboardingUpdateRequest {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  email?: string;
  mobile_number?: string;
  address_line_1?: string;
  city?: string;
  postal_code?: string;
  country?: string;
}

export interface OtpSentResponse {
  message: string;
  expires_at: string;
  resend_available_at: string;
  attempts_remaining?: number;
}

export interface OtpVerifyRequest {
  otp_code: string;
}

export interface OtpVerifyResponse {
  verified: boolean;
  message: string;
  attempts_remaining: number | null;
}

export interface CustomerProfileResponse {
  id: string;
  customer_id: string;
  profile_reference?: string;
  first_name: string;
  last_name: string;
  date_of_birth?: string;
  email: string;
  mobile_number: string;
  address_line_1?: string;
  city?: string;
  postal_code?: string;
  country?: string;
  status: CustomerStatus;
  email_verified?: boolean;
  sms_verified?: boolean;
  id_generation_method?: IdGenerationMethod;
  welcome_email_sent?: boolean;
  welcome_sms_sent?: boolean;
  onboarded_at?: string;
  created_at: string;
  updated_at?: string;
}

export interface CustomerListResponse {
  items: CustomerProfileResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface CustomerListParams {
  search?: string;
  status?: CustomerStatus;
  country?: string;
  sort_by?: SortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}

export interface CustomerUpdateRequest {
  first_name?: string;
  last_name?: string;
  address_line_1?: string;
  city?: string;
  postal_code?: string;
  country?: string;
  status?: CustomerStatus;
}

export interface WelcomeMessageResponse {
  email_sent: boolean;
  sms_sent: boolean;
  message?: string;
}

export interface SettingsResponse {
  id: string;
  id_generation_method: IdGenerationMethod;
  id_prefix: string;
  sequential_start?: number;
  otp_expiry_minutes: number;
  otp_max_attempts: number;
  otp_resend_cooldown_seconds: number;
  max_resends?: number;
  account_lock_duration_minutes: number;
  updated_at?: string;
}

export interface SettingsUpdateRequest {
  id_generation_method?: IdGenerationMethod;
  id_prefix?: string;
  otp_expiry_minutes?: number;
  otp_max_attempts?: number;
  otp_resend_cooldown_seconds?: number;
  max_resends?: number;
  account_lock_duration_minutes?: number;
}

export interface CountryItem {
  code: string;
  name: string;
}

export interface CountryListResponse {
  items: CountryItem[];
}