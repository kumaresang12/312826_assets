export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface CustomerCreateRequest {
  verification_token: string;
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  street_address?: string;
  city?: string;
  state_province?: string;
  postal_code?: string;
  country?: string;
  date_of_birth?: string;
  company_name?: string;
  job_title?: string;
  consents: {
    terms_of_service: boolean;
    privacy_policy: boolean;
    data_processing: boolean;
    marketing?: boolean;
    third_party_sharing?: boolean;
  };
}

export interface CustomerUpdateRequest {
  first_name?: string;
  last_name?: string;
  street_address?: string;
  city?: string;
  state_province?: string;
  postal_code?: string;
  country?: string;
  date_of_birth?: string;
  company_name?: string;
  job_title?: string;
  status?: CustomerStatus;
}

export interface CustomerResponse {
  id: string;
  customer_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string;
  street_address: string | null;
  city: string | null;
  state_province: string | null;
  postal_code: string | null;
  country: string | null;
  date_of_birth: string | null;
  company_name: string | null;
  job_title: string | null;
  status: CustomerStatus;
  email_verified: boolean;
  email_verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CustomerExportResponse {
  customer_data: CustomerResponse;
  consents: GdprConsentResponse[];
  audit_logs: AuditLogResponse[];
  export_timestamp: string;
  export_format: ExportFormat;
}

export interface GdprConsentResponse {
  id: string;
  customer_id: string;
  consent_type: ConsentType;
  status: ConsentStatus;
  version: string;
  granted_at: string | null;
  withdrawn_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface GdprConsentUpdateRequest {
  status: ConsentStatus;
  version?: string;
}

export interface AuditLogResponse {
  id: string;
  customer_id: string | null;
  action: AuditAction;
  resource_type: string;
  resource_id: string | null;
  user_agent: string | null;
  ip_address: string | null;
  details: object | null;
  created_at: string;
}

export interface CustomerListParams {
  search?: string;
  status?: CustomerStatus;
  email_verified?: boolean;
  country?: string;
  sort_by?: SortBy;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface CustomerListResponse {
  customers: CustomerResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface GdprConsentListParams {
  customer_id?: string;
  consent_type?: ConsentType[];
  status?: ConsentStatus;
  page?: number;
  page_size?: number;
}

export interface GdprConsentListResponse {
  consents: GdprConsentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AuditLogListParams {
  customer_id?: string;
  action?: AuditAction;
  from_date?: string;
  to_date?: string;
  page?: number;
  page_size?: number;
}

export interface AuditLogListResponse {
  logs: AuditLogResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface OtpSendRequest {
  phone_number: string;
}

export interface OtpSendResponse {
  session_id: string;
  expires_at: string;
}

export interface OtpVerifyRequest {
  session_id: string;
  otp_code: string;
}

export interface OtpVerifyResponse {
  verified: boolean;
  verification_token: string;
}

export interface EmailVerifyRequest {
  verification_token: string;
}

export interface EmailVerifyResponse {
  email_verified: boolean;
  verified_at: string;
}

export interface HealthResponse {
  status: string;
}

export const CUSTOMER_STATUS_OPTIONS = ['active', 'pending', 'suspended'] as const;
export type CustomerStatus = typeof CUSTOMER_STATUS_OPTIONS[number];

export const CONSENT_TYPE_OPTIONS = ['terms_of_service', 'privacy_policy', 'data_processing', 'marketing', 'third_party_sharing'] as const;
export type ConsentType = typeof CONSENT_TYPE_OPTIONS[number];

export const CONSENT_STATUS_OPTIONS = ['granted', 'withdrawn'] as const;
export type ConsentStatus = typeof CONSENT_STATUS_OPTIONS[number];

export const AUDIT_ACTION_OPTIONS = ['create', 'read', 'update', 'delete', 'export', 'consent_change'] as const;
export type AuditAction = typeof AUDIT_ACTION_OPTIONS[number];

export const SORT_BY_OPTIONS = ['created_at', 'first_name', 'last_name', 'customer_id'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];

export const EXPORT_FORMAT_OPTIONS = ['json', 'csv'] as const;
export type ExportFormat = typeof EXPORT_FORMAT_OPTIONS[number];