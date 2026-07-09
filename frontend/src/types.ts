export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface CustomerCreateRequest {
  name: string;
  mobile_number: string;
  email: string;
  address: string;
  date_of_birth: string;
}

export interface CustomerUpdateRequest {
  name?: string;
  address?: string;
}

export const CUSTOMER_STATUS_OPTIONS = ['pending', 'verified', 'rejected'] as const;
export type CustomerStatus = typeof CUSTOMER_STATUS_OPTIONS[number];

export interface CustomerResponse {
  id: string;
  customer_id: string;
  name: string;
  mobile_number: string;
  email: string;
  address: string;
  date_of_birth: string;
  status: CustomerStatus;
  mobile_verified: boolean;
  email_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface CustomerListParams {
  status?: CustomerStatus;
  search?: string;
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

export const OTP_CHANNEL_OPTIONS = ['sms', 'email'] as const;
export type OTPChannel = typeof OTP_CHANNEL_OPTIONS[number];

export interface OTPVerifyRequest {
  otp: string;
  channel: OTPChannel;
}

export interface OTPResendRequest {
  channel: OTPChannel;
}

export const DOCUMENT_TYPE_OPTIONS = ['national_id', 'passport', 'driving_license'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const DOCUMENT_STATUS_OPTIONS = ['pending', 'processing', 'verified', 'rejected'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];

export interface DocumentCreateRequest {
  customer_id: string;
  document_type: DocumentType;
  file: File;
}

export interface DocumentUpdateRequest {
  status?: DocumentStatus;
  rejection_reason?: string;
}

export interface DocumentResponse {
  id: string;
  customer_id: string;
  document_type: DocumentType;
  file_url: string;
  file_name: string;
  file_size: number;
  status: DocumentStatus;
  extracted_data: Record<string, unknown> | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentListParams {
  customer_id?: string;
  status?: DocumentStatus;
  page?: number;
  page_size?: number;
}

export interface DocumentListResponse {
  documents: DocumentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export const EVENT_TYPE_OPTIONS = ['otp_sent', 'otp_verified', 'document_uploaded', 'document_verified', 'profile_completed'] as const;
export type EventType = typeof EVENT_TYPE_OPTIONS[number];

export interface VerificationLogResponse {
  id: string;
  customer_id: string;
  event_type: EventType;
  event_data: Record<string, unknown>;
  ip_address: string;
  user_agent: string;
  created_at: string;
}

export interface VerificationLogListParams {
  customer_id?: string;
  event_type?: EventType[];
  page?: number;
  page_size?: number;
}

export interface VerificationLogListResponse {
  logs: VerificationLogResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}