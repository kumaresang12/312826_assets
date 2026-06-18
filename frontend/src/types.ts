export const APPLICATION_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'declined', 'offer_sent', 'offer_accepted', 'disbursed'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const LOAN_PURPOSE_OPTIONS = ['debt_consolidation', 'home_improvement', 'major_purchase', 'medical', 'auto', 'other'] as const;
export type LoanPurpose = typeof LOAN_PURPOSE_OPTIONS[number];
export const LOAN_TERM_OPTIONS = [12, 24, 36, 48, 60] as const;
export type LoanTerm = typeof LOAN_TERM_OPTIONS[number];
export const VERIFICATION_STATUS_OPTIONS = ['pending', 'passed', 'failed', 'manual_review'] as const;
export type VerificationStatus = typeof VERIFICATION_STATUS_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['pay_stub', 'tax_return', 'bank_statement', 'id_document', 'proof_of_address', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const DECISION_OPTIONS = ['approved', 'declined'] as const;
export type Decision = typeof DECISION_OPTIONS[number];
export const OFFER_STATUS_OPTIONS = ['pending', 'accepted', 'declined', 'expired'] as const;
export type OfferStatus = typeof OFFER_STATUS_OPTIONS[number];
export const DISBURSEMENT_STATUS_OPTIONS = ['pending', 'processing', 'completed', 'failed'] as const;
export type DisbursementStatus = typeof DISBURSEMENT_STATUS_OPTIONS[number];
export interface ApplicationCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  ssn: string;
  street_address: string;
  city: string;
  state: string;
  zip_code: string;
  employer_name: string;
  job_title: string;
  employment_start_date: string;
  annual_income: number;
  monthly_debt_payments?: number;
  loan_amount: number;
  loan_purpose: LoanPurpose;
  loan_term_months: LoanTerm;
}
export interface ApplicationUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  street_address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  employer_name?: string;
  job_title?: string;
  annual_income?: number;
  monthly_debt_payments?: number;
  loan_amount?: number;
  loan_purpose?: LoanPurpose;
  loan_term_months?: LoanTerm;
}
export interface ApplicationResponse {
  id: string;
  application_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  ssn_last_four: string;
  street_address: string;
  city: string;
  state: string;
  zip_code: string;
  employer_name: string;
  job_title: string;
  employment_start_date: string;
  annual_income: number;
  monthly_debt_payments: number;
  loan_amount: number;
  loan_purpose: LoanPurpose;
  loan_term_months: number;
  status: ApplicationStatus;
  credit_score: number | null;
  dti_ratio: number | null;
  verification_status: VerificationStatus | null;
  decline_reason: string | null;
  underwriter_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ApplicationListParams {
  status?: ApplicationStatus;
  search?: string;
  min_amount?: number;
  max_amount?: number;
  sort_by?: 'created_at' | 'loan_amount' | 'applicant_name';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ApplicationListResponse {
  items: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface VerificationResponse {
  application_id: string;
  identity_verified: boolean;
  credit_score: number;
  verification_status: 'passed' | 'failed' | 'manual_review';
  failure_reasons: string[];
}
export interface DecisionCreate {
  decision: Decision;
  decline_reason?: string | null;
  underwriter_notes?: string | null;
}
export interface DocumentCreate {
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  file_size_bytes?: number;
}
export interface DocumentResponse {
  id: string;
  application_id: string;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  file_size_bytes: number;
  verified: boolean;
  created_at: string;
}
export interface DocumentListResponse {
  items: DocumentResponse[];
}
export interface OfferCreate {
  application_id: string;
  interest_rate: number;
  origination_fee: number;
}
export interface OfferResponse {
  id: string;
  application_id: string;
  applicant_name: string;
  loan_amount: number;
  interest_rate: number;
  apr: number;
  loan_term_months: number;
  monthly_payment: number;
  origination_fee: number;
  total_repayment: number;
  status: OfferStatus;
  expires_at: string;
  created_at: string;
  updated_at: string;
}
export interface OfferListParams {
  status?: OfferStatus;
  page?: number;
  page_size?: number;
}
export interface OfferListResponse {
  items: OfferResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DisbursementCreate {
  offer_id: string;
  bank_account_number: string;
  bank_routing_number: string;
  account_holder_name: string;
}
export interface DisbursementResponse {
  id: string;
  offer_id: string;
  application_id: string;
  applicant_name: string;
  disbursement_amount: number;
  bank_account_last_four: string;
  status: DisbursementStatus;
  scheduled_date: string;
  completed_at: string | null;
  stripe_transfer_id: string | null;
  first_payment_due_date: string;
  failure_reason: string | null;
  created_at: string;
  updated_at: string;
}
export interface DisbursementListParams {
  status?: DisbursementStatus;
  page?: number;
  page_size?: number;
}
export interface DisbursementListResponse {
  items: DisbursementResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_applications: number;
  pending_review: number;
  approved_this_month: number;
  declined_this_month: number;
  total_disbursed_amount: number;
  average_loan_amount: number;
  approval_rate: number;
  pending_disbursements: number;
}