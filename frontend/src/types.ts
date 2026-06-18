export const APPLICATION_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'declined', 'offer_sent', 'signed', 'disbursed'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const LOAN_PURPOSE_OPTIONS = ['debt_consolidation', 'home_improvement', 'medical', 'auto', 'education', 'other'] as const;
export type LoanPurpose = typeof LOAN_PURPOSE_OPTIONS[number];
export const LOAN_TERM_OPTIONS = [12, 24, 36, 48, 60] as const;
export type LoanTerm = typeof LOAN_TERM_OPTIONS[number];
export const VERIFICATION_STATUS_OPTIONS = ['pending', 'passed', 'failed', 'manual_review'] as const;
export type VerificationStatus = typeof VERIFICATION_STATUS_OPTIONS[number];
export const DECISION_OPTIONS = ['approved', 'declined'] as const;
export type Decision = typeof DECISION_OPTIONS[number];
export const DECLINE_REASON_OPTIONS = ['low_credit_score', 'high_dti', 'insufficient_income', 'failed_verification', 'other'] as const;
export type DeclineReason = typeof DECLINE_REASON_OPTIONS[number];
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
  ssn_last_four: string;
  street_address: string;
  city: string;
  state: string;
  zip_code: string;
  employer_name: string;
  job_title: string;
  employment_start_date?: string | null;
  annual_income: number;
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
  loan_amount?: number;
  loan_purpose?: LoanPurpose;
  loan_term_months?: LoanTerm;
  underwriter_notes?: string | null;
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
  employment_start_date: string | null;
  annual_income: number;
  loan_amount: number;
  loan_purpose: string;
  loan_term_months: number;
  status: ApplicationStatus;
  credit_score: number | null;
  verification_status: VerificationStatus | null;
  dti_ratio: number | null;
  decision: Decision | null;
  decline_reason: string | null;
  underwriter_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ApplicationListParams {
  status?: ApplicationStatus;
  search?: string;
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
}
export interface VerificationResponse {
  application_id: string;
  verification_status: 'passed' | 'failed' | 'manual_review';
  credit_score: number | null;
  identity_verified: boolean;
  dti_ratio: number | null;
  verification_message: string;
}
export interface DecisionCreate {
  decision: Decision;
  decline_reason?: DeclineReason | null;
  underwriter_notes?: string | null;
}
export interface OfferCreate {
  interest_rate: number;
  loan_term_months: LoanTerm;
  origination_fee?: number;
}
export interface OfferResponse {
  id: string;
  application_id: string;
  application_number: string;
  applicant_name: string;
  loan_amount: number;
  interest_rate: number;
  apr: number;
  loan_term_months: number;
  monthly_payment: number;
  total_interest: number;
  total_payment: number;
  origination_fee: number;
  status: OfferStatus;
  expires_at: string;
  accepted_at: string | null;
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
}
export interface DisbursementCreate {
  offer_id: string;
  bank_account_number: string;
  bank_routing_number: string;
}
export interface DisbursementResponse {
  id: string;
  disbursement_number: string;
  offer_id: string;
  application_id: string;
  applicant_name: string;
  amount: number;
  bank_account_last_four: string;
  status: DisbursementStatus;
  scheduled_date: string;
  completed_at: string | null;
  first_payment_due: string;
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
}
export interface DashboardStats {
  total_applications: number;
  pending_review: number;
  approved_this_month: number;
  declined_this_month: number;
  approval_rate: number;
  total_disbursed_amount: number;
  average_loan_amount: number;
  average_processing_days: number;
}