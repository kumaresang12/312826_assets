export const CLAIM_STATUS_OPTIONS = ['submitted', 'under_review', 'approved', 'denied', 'paid'] as const;
export type ClaimStatus = typeof CLAIM_STATUS_OPTIONS[number];
export const CLAIM_TYPE_OPTIONS = ['health', 'property', 'auto', 'life'] as const;
export type ClaimType = typeof CLAIM_TYPE_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['medical_record', 'invoice', 'photo', 'police_report', 'id_document', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const PAYMENT_METHOD_OPTIONS = ['ach', 'wire', 'check', 'debit_card'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];
export const PAYMENT_STATUS_OPTIONS = ['pending', 'processing', 'completed', 'failed'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];
export const ADJUDICATION_DECISION_OPTIONS = ['approved', 'denied'] as const;
export type AdjudicationDecision = typeof ADJUDICATION_DECISION_OPTIONS[number];
export interface ClaimResponse {
  id: string;
  claim_number: string;
  policyholder_name: string;
  policyholder_email: string;
  policy_number: string;
  claim_type: ClaimType;
  status: ClaimStatus;
  claim_amount: number;
  approved_amount: number | null;
  incident_date: string;
  description: string;
  adjuster_notes: string | null;
  due_date: string;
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
  policyholder_name: string;
  policyholder_email: string;
  policy_number: string;
  claim_type: ClaimType;
  claim_amount: number;
  incident_date: string;
  description: string;
}
export interface ClaimUpdateRequest {
  policyholder_name?: string;
  policyholder_email?: string;
  claim_amount?: number;
  description?: string;
}
export interface AdjudicationRequest {
  decision: AdjudicationDecision;
  approved_amount?: number | null;
  adjuster_notes: string;
}
export interface DocumentResponse {
  id: string;
  claim_id: string;
  file_name: string;
  document_type: DocumentType;
  file_url: string;
  file_size_bytes: number;
  created_at: string;
}
export interface DocumentListResponse {
  items: DocumentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DocumentCreateRequest {
  claim_id: string;
  file_name: string;
  document_type: DocumentType;
  file_url: string;
  file_size_bytes?: number;
}
export interface PaymentResponse {
  id: string;
  claim_id: string;
  amount: number;
  payment_method: PaymentMethod;
  status: PaymentStatus;
  payee_name: string;
  payee_account_last_four: string | null;
  transaction_reference: string | null;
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
  payee_account_last_four?: string;
}
export interface PaymentUpdateRequest {
  status?: PaymentStatus;
  transaction_reference?: string;
}
export interface DashboardStatsResponse {
  total_claims: number;
  claims_submitted: number;
  claims_under_review: number;
  claims_approved: number;
  claims_denied: number;
  claims_paid: number;
  overdue_claims: number;
  total_claim_amount: number;
  total_approved_amount: number;
  total_paid_amount: number;
  pending_payments: number;
}
export interface ClaimListParams {
  status?: ClaimStatus;
  claim_type?: ClaimType;
  policyholder_name?: string;
  sort_by?: 'created_at' | 'claim_amount' | 'due_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DocumentListParams {
  claim_id?: string;
  document_type?: DocumentType;
  page?: number;
  page_size?: number;
}
export interface PaymentListParams {
  claim_id?: string;
  status?: PaymentStatus;
  payment_method?: PaymentMethod;
  sort_by?: 'created_at' | 'amount';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}