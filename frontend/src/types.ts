export interface ErrorResponse {
  status_code: number
  error_type: string
  message: string
  details: object | null
}

export interface CustomerCreateRequest {
  email: string
  password: string
  first_name: string
  last_name: string
  phone: string | null
  gdpr_consent: boolean
  gdpr_consent_version: string
  marketing_consent: boolean
  ccpa_opt_out: boolean
  registration_source: string
}

export interface CustomerUpdateRequest {
  first_name?: string
  last_name?: string
  phone?: string | null
  account_status?: AccountStatus
  marketing_consent?: boolean
  ccpa_opt_out?: boolean
}

export interface CustomerResponse {
  id: string
  email: string
  first_name: string
  last_name: string
  phone: string | null
  email_verified: boolean
  email_verified_at: string | null
  account_status: AccountStatus
  is_active: boolean
  risk_score: number
  risk_flags: object | null
  gdpr_consent: boolean
  gdpr_consent_timestamp: string | null
  gdpr_consent_version: string
  marketing_consent: boolean
  ccpa_opt_out: boolean
  registration_source: string
  registration_ip_address: string | null
  user_agent: string | null
  created_at: string
  updated_at: string
}

export interface NotificationResponse {
  id: string
  customer_id: string
  customer_email: string
  notification_type: NotificationType
  channel: Channel
  status: NotificationStatus
  subject: string | null
  template_id: string | null
  error_message: string | null
  retry_count: number
  sent_at: string | null
  created_at: string
  updated_at: string
}

export interface AuditLogResponse {
  id: string
  customer_id: string | null
  customer_email: string | null
  action_type: ActionType
  description: string
  ip_address: string | null
  user_agent: string | null
  metadata: object | null
  created_at: string
}

export interface CustomerListResponse {
  data: CustomerResponse[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export interface NotificationListResponse {
  data: NotificationResponse[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export interface AuditLogListResponse {
  data: AuditLogResponse[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export interface CustomerListParams {
  search?: string
  account_status?: AccountStatus
  email_verified?: boolean
  registration_source?: string
  risk_score_min?: number
  risk_score_max?: number
  sort_by?: 'created_at' | 'email' | 'risk_score' | 'last_name'
  order?: 'asc' | 'desc'
  page?: number
  page_size?: number
}

export interface NotificationListParams {
  customer_id?: string
  notification_type?: NotificationType
  status?: NotificationStatus
  channel?: Channel
  sort_by?: 'created_at' | 'sent_at'
  order?: 'asc' | 'desc'
  page?: number
  page_size?: number
}

export interface AuditLogListParams {
  customer_id?: string
  action_type?: ActionType
  from_date?: string
  to_date?: string
  page?: number
  page_size?: number
}

export interface EmailVerificationRequest {
  token: string
  email: string
}

export interface ResendVerificationRequest {
  email: string
}

export interface HealthResponse {
  status: string
}

export interface EmailVerificationResponse {
  message: string
  customer: CustomerResponse
}

export interface ResendVerificationResponse {
  message: string
}

export const ACCOUNT_STATUS_OPTIONS = ['pending', 'active', 'suspended', 'deleted'] as const
export type AccountStatus = typeof ACCOUNT_STATUS_OPTIONS[number]

export const NOTIFICATION_TYPE_OPTIONS = ['verification_email', 'welcome_email', 'marketing_email'] as const
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number]

export const NOTIFICATION_STATUS_OPTIONS = ['pending', 'sent', 'failed', 'queued'] as const
export type NotificationStatus = typeof NOTIFICATION_STATUS_OPTIONS[number]

export const CHANNEL_OPTIONS = ['smtp', 'sendgrid', 'mailchimp'] as const
export type Channel = typeof CHANNEL_OPTIONS[number]

export const ACTION_TYPE_OPTIONS = ['registration', 'verification', 'profile_update', 'consent_change', 'login', 'password_reset'] as const
export type ActionType = typeof ACTION_TYPE_OPTIONS[number]

export const REGISTRATION_SOURCE_OPTIONS = ['web', 'mobile', 'api'] as const
export type RegistrationSource = typeof REGISTRATION_SOURCE_OPTIONS[number]

export const SORT_BY_OPTIONS = ['created_at', 'email', 'risk_score', 'last_name'] as const
export type SortBy = typeof SORT_BY_OPTIONS[number]

export const ORDER_OPTIONS = ['asc', 'desc'] as const
export type Order = typeof ORDER_OPTIONS[number]