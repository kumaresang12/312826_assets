export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface CustomerCreateRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string;
  password: string;
  date_of_birth?: string;
  address?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  country?: string;
}

export interface CustomerUpdateRequest {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone_number?: string;
  date_of_birth?: string;
  address?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  country?: string;
}

export const CUSTOMER_STATUS_OPTIONS = ['pending', 'verified', 'suspended'] as const;
export type CustomerStatus = typeof CUSTOMER_STATUS_OPTIONS[number];

export const SORT_BY_OPTIONS = ['created_at', 'customer_id', 'email'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export interface CustomerResponse {
  id: string;
  customer_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string;
  status: CustomerStatus;
  date_of_birth: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  country: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CustomerListParams {
  page?: number;
  page_size?: number;
  search?: string;
  status?: CustomerStatus;
  sort_by?: SortBy;
  order?: Order;
}

export interface CustomerListResponse {
  customers: CustomerResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface SendOtpRequest {
  phone_number: string;
  customer_id: string;
}

export interface SendOtpResponse {
  session_id: string;
  expires_at: string;
  attempts_remaining: number;
  resend_available_at: string;
}

export interface VerifyOtpRequest {
  session_id: string;
  otp_code: string;
}

export interface VerifyOtpResponse {
  verified: boolean;
  customer_id: string;
}

export interface ResendOtpRequest {
  session_id: string;
}

export interface ResendOtpResponse {
  resent: boolean;
  resends_remaining: number;
  resend_available_at: string;
}

export interface UpdateStatusRequest {
  status: CustomerStatus;
  reason?: string;
}

export interface DashboardStatsResponse {
  total_customers: number;
  verified_customers: number;
  pending_customers: number;
  suspended_customers: number;
  registrations_today: number;
  registrations_this_week: number;
  verification_rate: number;
  avg_verification_time: number;
}

export interface SettingsUpdateRequest {
  otp_expiry_minutes?: number;
  otp_max_attempts?: number;
  otp_resend_cooldown_seconds?: number;
  otp_max_resends?: number;
  welcome_email_enabled?: boolean;
  welcome_sms_enabled?: boolean;
  crm_integration_enabled?: boolean;
}

export interface SettingsResponse {
  id: string;
  otp_expiry_minutes: number;
  otp_max_attempts: number;
  otp_resend_cooldown_seconds: number;
  otp_max_resends: number;
  welcome_email_enabled: boolean;
  welcome_sms_enabled: boolean;
  crm_integration_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface HealthResponse {
  status: string;
}