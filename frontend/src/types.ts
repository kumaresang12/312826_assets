export const CLAIM_STATUS_OPTIONS = ['submitted', 'under_review', 'approved', 'denied', 'paid'] as const;
export type ClaimStatus = typeof CLAIM_STATUS_OPTIONS[number];
export const CLAIM_TYPE_OPTIONS = ['health', 'property', 'auto', 'life'] as const;
export type ClaimType = typeof CLAIM_TYPE_OPTIONS[number];
export const CLAIM_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
export type ClaimPriority = typeof CLAIM_PRIORITY_OPTIONS[number];
export const POLICY_STATUS_OPTIONS = ['active', 'expired', 'cancelled'] as const;
export type PolicyStatus = typeof POLICY_STATUS_OPTIONS[number];
export const POLICY_TYPE_OPTIONS = ['health', 'property', 'auto', 'life'] as const;
export type PolicyType = typeof POLICY_TYPE_OPTIONS[number];
export const PAYMENT_STATUS_OPTIONS = ['pending', 'processing', 'completed', 'failed'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];
export const PAYMENT_METHOD_OPTIONS = ['ach', 'wire', 'check', 'debit_card'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];
export const ADJUDICATION_DECISION_OPTIONS = ['approved', 'denied'] as const;
export type AdjudicationDecision = typeof ADJUDICATION_DECISION_OPTIONS[number];
export interface ClaimResponse {
  id: string;
  claim_number: string;
  policy_id: string;
  policy_number: string;
  policyholder_name: string;
  claim_type: ClaimType;
  status: ClaimStatus;
  priority: ClaimPriority;
  description: string;
  claim_amount: number;
  approved_amount: number | null;
  incident_date: string;
  incident_location: string | null;
  due_date: string;
  adjuster_notes: string | null;
  denial_reason: string | null;
  notes: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface ClaimListResponse {
  items: ClaimResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ClaimCreateRequest {
  policy_id: string;
  claim_type: ClaimType;
  description: string;
  claim_amount: number;
  incident_date: string;
  incident_location?: string | null;
  notes?: string | null;
}
export interface ClaimUpdateRequest {
  description?: string;
  claim_amount?: number;
  incident_location?: string | null;
  notes?: string | null;
  priority?: ClaimPriority;
}
export interface AdjudicationRequest {
  decision: AdjudicationDecision;
  approved_amount?: number | null;
  adjuster_notes: string;
  denial_reason?: string | null;
}
export interface PolicyResponse {
  id: string;
  policy_number: string;
  policy_type: PolicyType;
  status: PolicyStatus;
  holder_name: string;
  holder_email: string;
  holder_phone: string | null;
  holder_address: string | null;
  premium_amount: number;
  coverage_amount: number;
  deductible_amount: number;
  effective_date: string;
  expiration_date: string;
  claims_count: number;
  created_at: string;
  updated_at: string;
}
export interface PolicyListResponse {
  items: PolicyResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface PolicyCreateRequest {
  policy_type: PolicyType;
  holder_name: string;
  holder_email: string;
  holder_phone?: string | null;
  holder_address?: string | null;
  premium_amount: number;
  coverage_amount: number;
  deductible_amount?: number;
  effective_date: string;
  expiration_date: string;
}
export interface PolicyUpdateRequest {
  holder_name?: string;
  holder_email?: string;
  holder_phone?: string | null;
  holder_address?: string | null;
  premium_amount?: number;
  coverage_amount?: number;
  deductible_amount?: number;
  expiration_date?: string;
  status?: PolicyStatus;
}
export interface PaymentResponse {
  id: string;
  payment_reference: string;
  claim_id: string;
  claim_number: string;
  amount: number;
  payment_method: PaymentMethod;
  status: PaymentStatus;
  payee_name: string;
  payee_account_last_four: string | null;
  notes: string | null;
  failure_reason: string | null;
  processed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface PaymentListResponse {
  items: PaymentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface PaymentCreateRequest {
  claim_id: string;
  amount: number;
  payment_method: PaymentMethod;
  payee_name: string;
  payee_account_last_four?: string | null;
  notes?: string | null;
}
export interface PaymentUpdateRequest {
  status?: PaymentStatus;
  notes?: string | null;
  failure_reason?: string | null;
}
export interface DashboardStatsResponse {
  total_claims: number;
  claims_submitted: number;
  claims_under_review: number;
  claims_approved: number;
  claims_denied: number;
  claims_paid: number;
  overdue_claims: number;
  total_policies: number;
  active_policies: number;
  total_payments_pending: number;
  total_payments_completed: number;
}
export interface ClaimListParams {
  search?: string;
  status?: ClaimStatus;
  claim_type?: ClaimType;
  priority?: ClaimPriority;
  sort_by?: 'created_at' | 'claim_amount' | 'due_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PolicyListParams {
  search?: string;
  policy_type?: PolicyType;
  status?: PolicyStatus;
  sort_by?: 'created_at' | 'expiration_date' | 'premium_amount';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PaymentListParams {
  claim_id?: string;
  status?: PaymentStatus;
  payment_method?: PaymentMethod;
  sort_by?: 'created_at' | 'amount' | 'processed_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}