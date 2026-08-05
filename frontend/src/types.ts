export const PARTNER_STATUS_OPTIONS = ['active', 'inactive', 'suspended'] as const;
export type PartnerStatus = typeof PARTNER_STATUS_OPTIONS[number];
export const WELCOME_CHANNEL_OPTIONS = ['email', 'sms', 'none'] as const;
export type WelcomeChannel = typeof WELCOME_CHANNEL_OPTIONS[number];
export const VERIFICATION_STATUS_OPTIONS = ['fully_verified', 'email_only', 'phone_only', 'unverified'] as const;
export type VerificationStatus = typeof VERIFICATION_STATUS_OPTIONS[number];
export const EVENT_TYPE_OPTIONS = ['customer.created', 'customer.updated', 'customer.verification_status_changed'] as const;
export type EventType = typeof EVENT_TYPE_OPTIONS[number];
export interface Address {
  street: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
}
export interface PartnerResponse {
  id: string;
  name: string;
  partner_code: string;
  contact_email: string;
  contact_phone: string | null;
  welcome_message_channel: WelcomeChannel;
  status: PartnerStatus;
  rate_limit_per_minute: number;
  customer_count: number;
  created_at: string;
  updated_at: string;
}
export interface PartnerCreate {
  name: string;
  partner_code: string;
  contact_email: string;
  contact_phone?: string | null;
  welcome_message_channel?: WelcomeChannel;
  status?: PartnerStatus;
  rate_limit_per_minute?: number;
}
export interface PartnerUpdate {
  name?: string;
  contact_email?: string;
  contact_phone?: string | null;
  welcome_message_channel?: WelcomeChannel;
  status?: PartnerStatus;
  rate_limit_per_minute?: number;
}
export interface PartnerListParams {
  search?: string;
  status?: PartnerStatus;
  sort_by?: 'name' | 'created_at' | 'customer_count';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PartnerListResponse {
  items: PartnerResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface CustomerResponse {
  id: string;
  master_customer_id: string;
  partner_id: string;
  partner_name: string;
  partner_customer_id: string | null;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  suffix: string | null;
  date_of_birth: string;
  email: string | null;
  phone: string | null;
  email_verified: boolean;
  phone_verified: boolean;
  verification_status: VerificationStatus;
  address: Address;
  preferred_language: string;
  marketing_opt_in: boolean;
  created_at: string;
  updated_at: string;
}
export interface CustomerOnboardRequest {
  partner_id: string;
  partner_customer_id?: string | null;
  first_name: string;
  middle_name?: string | null;
  last_name: string;
  suffix?: string | null;
  date_of_birth: string;
  email?: string | null;
  phone?: string | null;
  email_verified?: boolean;
  phone_verified?: boolean;
  verification_date?: string | null;
  address: Address;
  preferred_language?: string;
  marketing_opt_in?: boolean;
}
export interface CustomerOnboardResponse {
  id: string;
  master_customer_id: string;
  verification_status: VerificationStatus;
  welcome_message_sent: boolean;
  welcome_message_channel: WelcomeChannel | null;
  created_at: string;
}
export interface CustomerUpdate {
  first_name?: string;
  middle_name?: string | null;
  last_name?: string;
  suffix?: string | null;
  email?: string | null;
  phone?: string | null;
  email_verified?: boolean;
  phone_verified?: boolean;
  address?: Address;
  preferred_language?: string;
  marketing_opt_in?: boolean;
}
export interface CustomerListParams {
  search?: string;
  partner_id?: string;
  verification_status?: VerificationStatus;
  sort_by?: 'last_name' | 'created_at' | 'master_customer_id';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface CustomerListResponse {
  items: CustomerResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface WebhookResponse {
  id: string;
  partner_id: string;
  partner_name: string;
  url: string;
  event_types: EventType[];
  is_active: boolean;
  last_triggered_at: string | null;
  success_count: number;
  failure_count: number;
  created_at: string;
  updated_at: string;
}
export interface WebhookCreate {
  partner_id: string;
  url: string;
  event_types: EventType[];
  secret_key?: string | null;
  is_active?: boolean;
}
export interface WebhookUpdate {
  url?: string;
  event_types?: EventType[];
  secret_key?: string | null;
  is_active?: boolean;
}
export interface WebhookListParams {
  partner_id?: string;
  event_type?: EventType;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface WebhookListResponse {
  items: WebhookResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface WebhookTestResponse {
  success: boolean;
  response_code: number;
  response_time_ms: number;
  message: string;
}
export interface DashboardStats {
  total_customers: number;
  customers_today: number;
  total_partners: number;
  active_partners: number;
  fully_verified_customers: number;
  pending_verification_customers: number;
  webhooks_delivered_today: number;
  webhook_failure_rate: number;
}