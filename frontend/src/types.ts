export const POLICYHOLDER_STATUS_OPTIONS = ['active', 'inactive', 'pending_verification'] as const;
export type PolicyholderStatus = typeof POLICYHOLDER_STATUS_OPTIONS[number];
export const CLAIM_TYPE_OPTIONS = ['medical', 'auto', 'property', 'liability'] as const;
export type ClaimType = typeof CLAIM_TYPE_OPTIONS[number];
export const CLAIM_STATUS_OPTIONS = ['submitted', 'under_review', 'approved', 'rejected', 'paid'] as const;
export type ClaimStatus = typeof CLAIM_STATUS_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['receipt', 'invoice', 'police_report', 'medical_record', 'photo', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const VERIFICATION_STATUS_OPTIONS = ['pending', 'verified', 'rejected'] as const;
export type VerificationStatus = typeof VERIFICATION_STATUS_OPTIONS[number];
export const PAYMENT_METHOD_OPTIONS = ['bank_transfer', 'check', 'direct_deposit'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];
export const PAYMENT_STATUS_OPTIONS = ['pending', 'processing', 'completed', 'failed'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];
export interface Policyholder {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  address: string;
  date_of_birth: string;
  policy_number: string;
  status: PolicyholderStatus;
  created_at: string;
  updated_at: string;
}
export interface PolicyholderCreate {
  full_name: string;
  email: string;
  phone: string;
  address: string;
  date_of_birth: string;
  status?: PolicyholderStatus;
}
export interface PolicyholderUpdate {
  full_name?: string;
  email?: string;
  phone?: string;
  address?: string;
  date_of_birth?: string;
  status?: PolicyholderStatus;
}
export interface PolicyholderListResponse {
  items: Policyholder[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface PolicyholderListParams {
  search?: string;
  status?: PolicyholderStatus;
  sort_by?: 'full_name' | 'email' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface Claim {
  id: string;
  claim_number: string;
  policyholder_id: string;
  policyholder_name: string;
  claim_type: ClaimType;
  description: string;
  incident_date: string;
  amount: number;
  approved_amount: number | null;
  status: ClaimStatus;
  reviewer_notes: string | null;
  submitted_at: string;
  created_at: string;
  updated_at: string;
}
export interface ClaimCreate {
  policyholder_id: string;
  claim_type: ClaimType;
  description: string;
  incident_date: string;
  amount: number;
}
export interface ClaimUpdate {
  claim_type?: ClaimType;
  description?: string;
  incident_date?: string;
  amount?: number;
  approved_amount?: number | null;
  reviewer_notes?: string | null;
}
export interface ClaimStatusUpdate {
  status: ClaimStatus;
  approved_amount?: number | null;
  reviewer_notes?: string | null;
}
export interface ClaimListResponse {
  items: Claim[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ClaimListParams {
  search?: string;
  status?: ClaimStatus;
  policyholder_id?: string;
  claim_type?: ClaimType;
  sort_by?: 'claim_number' | 'amount' | 'submitted_at' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface Document {
  id: string;
  claim_id: string;
  file_name: string;
  file_url: string;
  file_size: number;
  document_type: DocumentType;
  verification_status: VerificationStatus;
  verification_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface DocumentCreate {
  claim_id: string;
  file_name: string;
  file_url: string;
  file_size?: number;
  document_type: DocumentType;
}
export interface DocumentUpdate {
  file_name?: string;
  document_type?: DocumentType;
}
export interface DocumentVerification {
  verification_status: VerificationStatus;
  verification_notes?: string | null;
}
export interface DocumentListResponse {
  items: Document[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DocumentListParams {
  claim_id?: string;
  document_type?: DocumentType;
  verification_status?: VerificationStatus;
  page?: number;
  page_size?: number;
}
export interface Payment {
  id: string;
  payment_reference: string;
  claim_id: string;
  claim_number: string;
  amount: number;
  payment_method: PaymentMethod;
  status: PaymentStatus;
  processed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface PaymentCreate {
  claim_id: string;
  amount: number;
  payment_method: PaymentMethod;
}
export interface PaymentListResponse {
  items: Payment[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface PaymentListParams {
  claim_id?: string;
  status?: PaymentStatus;
  page?: number;
  page_size?: number;
}
export interface DashboardSummary {
  total_policyholders: number;
  total_claims: number;
  claims_submitted: number;
  claims_under_review: number;
  claims_approved: number;
  claims_rejected: number;
  claims_paid: number;
  total_claimed_amount: number;
  total_approved_amount: number;
  total_paid_amount: number;
  pending_payments: number;
}