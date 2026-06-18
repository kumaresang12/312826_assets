export const APPLICATION_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'declined', 'offer_sent', 'offer_accepted', 'disbursed'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const VERIFICATION_STATUS_OPTIONS = ['pending', 'passed', 'failed', 'manual_review'] as const;
export type VerificationStatus = typeof VERIFICATION_STATUS_OPTIONS[number];
export const LOAN_PURPOSE_OPTIONS = ['debt_consolidation', 'home_improvement', 'major_purchase', 'medical', 'auto', 'other'] as const;
export type LoanPurpose = typeof LOAN_PURPOSE_OPTIONS[number];
export const LOAN_TERM_OPTIONS = [12, 24, 36, 48, 60] as const;
export type LoanTerm = typeof LOAN_TERM_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['income_verification', 'id_document', 'bank_statement', 'promissory_note', 'disclosure'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const DECISION_OPTIONS = ['approved', 'declined'] as const;
export type Decision = typeof DECISION_OPTIONS[number];
export const DISBURSEMENT_STATUS_OPTIONS = ['pending', 'processing', 'completed', 'failed'] as const;
export type DisbursementStatus = typeof DISBURSEMENT_STATUS_OPTIONS[number];
export interface ApplicationResponse {
  id: string;
  application_number: string;
  applicant_first_name: string;
  applicant_last_name: string;
  applicant_email: string;
  applicant_phone: string;
  applicant_dob: string;
  address_street: string;
  address_city: string;
  address_state: string;
  address_zip: string;
  employer_name: string;
  job_title: string;
  employment_start_date: string;
  annual_income: number;
  requested_amount: number;
  loan_purpose: string;
  loan_term_months: number;
  status: ApplicationStatus;
  credit_score: number | null;
  verification_status: VerificationStatus | null;
  dti_ratio: number | null;
  decision_reason: string | null;
  approved_amount: number | null;
  interest_rate: number | null;
  monthly_payment: number | null;
  offer_expires_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ApplicationCreate {
  applicant_first_name: string;
  applicant_last_name: string;
  applicant_email: string;
  applicant_phone: string;
  applicant_dob: string;
  applicant_ssn: string;
  address_street: string;
  address_city: string;
  address_state: string;
  address_zip: string;
  employer_name: string;
  job_title: string;
  employment_start_date: string;
  annual_income: number;
  requested_amount: number;
  loan_purpose: LoanPurpose;
  loan_term_months: LoanTerm;
}
export interface ApplicationUpdate {
  applicant_phone?: string;
  address_street?: string;
  address_city?: string;
  address_state?: string;
  address_zip?: string;
  employer_name?: string;
  job_title?: string;
  annual_income?: number;
  requested_amount?: number;
  loan_purpose?: LoanPurpose;
  loan_term_months?: LoanTerm;
}
export interface ApplicationListParams {
  status?: ApplicationStatus;
  applicant_email?: string;
  min_amount?: number;
  max_amount?: number;
  sort_by?: 'created_at' | 'requested_amount' | 'applicant_name';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ApplicationListResponse {
  items: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface VerificationResponse {
  application_id: string;
  verification_status: 'passed' | 'failed' | 'manual_review';
  credit_score: number;
  identity_verified: boolean;
  verification_details: string | null;
}
export interface DecisionCreate {
  decision: Decision;
  decision_reason?: string | null;
  underwriter_name: string;
}
export interface OfferCreate {
  approved_amount: number;
  interest_rate: number;
  term_months: LoanTerm;
  origination_fee?: number;
}
export interface OfferResponse {
  application_id: string;
  approved_amount: number;
  interest_rate: number;
  term_months: number;
  monthly_payment: number;
  origination_fee: number;
  apr: number;
  total_repayment: number;
  offer_expires_at: string;
}
export interface DisbursementCreate {
  bank_account_number: string;
  bank_routing_number: string;
  account_holder_name: string;
}
export interface DisbursementResponse {
  id: string;
  application_id: string;
  disbursement_amount: number;
  disbursement_status: DisbursementStatus;
  scheduled_date: string;
  first_payment_due: string;
  stripe_transfer_id: string | null;
  created_at: string;
}
export interface DocumentResponse {
  id: string;
  application_id: string;
  document_type: string;
  file_name: string;
  file_url: string;
  file_size_bytes: number;
  verified: boolean;
  created_at: string;
}
export interface DocumentCreate {
  application_id: string;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  file_size_bytes?: number;
}
export interface DocumentListParams {
  application_id?: string;
  document_type?: DocumentType;
  page?: number;
  page_size?: number;
}
export interface DocumentListResponse {
  items: DocumentResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface UnderwritingNoteResponse {
  id: string;
  application_id: string;
  note_text: string;
  author_name: string;
  created_at: string;
}
export interface UnderwritingNoteCreate {
  application_id: string;
  note_text: string;
  author_name: string;
}
export interface UnderwritingNoteListParams {
  application_id?: string;
  page?: number;
  page_size?: number;
}
export interface UnderwritingNoteListResponse {
  items: UnderwritingNoteResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardStats {
  total_applications: number;
  pending_review: number;
  approved_this_month: number;
  declined_this_month: number;
  total_disbursed_amount: number;
  approval_rate: number;
  average_processing_days: number;
}