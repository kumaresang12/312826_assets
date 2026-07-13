export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface ClaimRequest {
  policy_id: string;
  claim_type: ClaimType;
  claimant_name: string;
  claimant_email: string;
  claimant_phone?: string;
  claim_amount: number;
  incident_date: string;
  description?: string;
  service_details?: Record<string, unknown>;
  death_details?: Record<string, unknown>;
}

export interface ClaimUpdateRequest {
  status?: ClaimStatus;
  claim_amount?: number;
  description?: string;
  reviewer_notes?: string;
}

export interface ClaimResponse {
  id: string;
  claim_number: string;
  policy_id: string;
  policy_number: string;
  claim_type: ClaimType;
  claimant_name: string;
  claimant_email: string;
  claimant_phone?: string;
  claim_amount: number;
  incident_date: string;
  description?: string;
  status: ClaimStatus;
  complexity_score: number;
  assigned_specialist?: string;
  reviewer_notes?: string;
  service_details?: Record<string, unknown>;
  death_details?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface PolicyRequest {
  policy_type: PolicyType;
  holder_name: string;
  holder_email: string;
  holder_phone?: string;
  effective_date: string;
  expiration_date?: string;
  premium_amount: number;
  deductible?: number;
  coverage_limits?: Record<string, unknown>;
}

export interface PolicyResponse {
  id: string;
  policy_number: string;
  policy_type: PolicyType;
  holder_name: string;
  holder_email: string;
  holder_phone?: string;
  status: PolicyStatus;
  effective_date: string;
  expiration_date?: string;
  premium_amount: number;
  deductible?: number;
  coverage_limits?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface AuditLogResponse {
  id: string;
  claim_id: string;
  event_type: string;
  description: string;
  user_id: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

export interface ClaimListParams {
  status?: ClaimStatus;
  claim_type?: ClaimType;
  policy_number?: string;
  claimant_name?: string;
  sort_by?: 'created_at' | 'claim_amount' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ClaimListResponse {
  items: ClaimResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface PolicyListParams {
  policy_number?: string;
  policy_type?: PolicyType;
  status?: PolicyStatus;
  holder_name?: string;
  page?: number;
  page_size?: number;
}

export interface PolicyListResponse {
  items: PolicyResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AuditLogListParams {
  claim_id?: string;
  event_type?: EventType;
  user_id?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface AuditLogListResponse {
  items: AuditLogResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export const CLAIM_STATUS_OPTIONS = ['pending', 'approved', 'rejected', 'under_review', 'requires_documents'] as const;
export type ClaimStatus = typeof CLAIM_STATUS_OPTIONS[number];

export const CLAIM_TYPE_OPTIONS = ['health', 'life'] as const;
export type ClaimType = typeof CLAIM_TYPE_OPTIONS[number];

export const POLICY_TYPE_OPTIONS = ['health', 'life'] as const;
export type PolicyType = typeof POLICY_TYPE_OPTIONS[number];

export const POLICY_STATUS_OPTIONS = ['active', 'expired', 'cancelled'] as const;
export type PolicyStatus = typeof POLICY_STATUS_OPTIONS[number];

export const EVENT_TYPE_OPTIONS = ['claim_created', 'validation_completed', 'routed_to_specialist', 'approved', 'rejected'] as const;
export type EventType = typeof EVENT_TYPE_OPTIONS[number];

export const SORT_BY_OPTIONS = ['created_at', 'claim_amount', 'status'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];