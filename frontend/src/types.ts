export const APPLICATION_STATUS_OPTIONS = ['draft', 'submitted', 'document_verification', 'credit_check', 'underwriting', 'approved', 'rejected', 'withdrawn'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const LOAN_PURPOSE_OPTIONS = ['home_improvement', 'medical', 'education', 'wedding', 'travel', 'debt_consolidation', 'other'] as const;
export type LoanPurpose = typeof LOAN_PURPOSE_OPTIONS[number];
export const EMPLOYMENT_TYPE_OPTIONS = ['salaried', 'self_employed', 'business'] as const;
export type EmploymentType = typeof EMPLOYMENT_TYPE_OPTIONS[number];
export const ACCOUNT_TYPE_OPTIONS = ['savings', 'current'] as const;
export type AccountType = typeof ACCOUNT_TYPE_OPTIONS[number];
export const DECISION_OPTIONS = ['auto_approved', 'referred', 'auto_rejected'] as const;
export type Decision = typeof DECISION_OPTIONS[number];
export const SCORE_RANGE_OPTIONS = ['poor', 'fair', 'good', 'excellent'] as const;
export type ScoreRange = typeof SCORE_RANGE_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['pan_card', 'aadhaar', 'salary_slip', 'bank_statement', 'itr', 'address_proof', 'photo'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const DOCUMENT_STATUS_OPTIONS = ['pending', 'uploaded', 'verified', 'rejected'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];
export const CONTENT_TYPE_OPTIONS = ['application/pdf', 'image/jpeg', 'image/png'] as const;
export type ContentType = typeof CONTENT_TYPE_OPTIONS[number];
export const LOAN_STATUS_OPTIONS = ['active', 'closed', 'overdue'] as const;
export type LoanStatus = typeof LOAN_STATUS_OPTIONS[number];
export const EMI_STATUS_OPTIONS = ['paid', 'pending', 'overdue'] as const;
export type EMIStatus = typeof EMI_STATUS_OPTIONS[number];
export const PAYMENT_STATUS_OPTIONS = ['paid', 'pending', 'overdue', 'bounced'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];
export const PAYMENT_MODE_OPTIONS = ['nach', 'upi', 'netbanking', 'card'] as const;
export type PaymentMode = typeof PAYMENT_MODE_OPTIONS[number];
export interface ApplicationCreate {
  requested_amount: number;
  tenure_months: number;
  loan_purpose: LoanPurpose;
  pan_number?: string;
  aadhaar_last_four?: string;
  full_name?: string;
  date_of_birth?: string;
  mobile_number?: string;
  email?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  pincode?: string;
  employment_type?: EmploymentType;
  employer_name?: string;
  designation?: string;
  employment_tenure_months?: number;
  gross_monthly_income?: number;
  net_monthly_income?: number;
  existing_emi_amount?: number;
  credit_card_obligations?: number;
  bank_name?: string;
  account_number?: string;
  ifsc_code?: string;
  account_type?: AccountType;
}
export interface ApplicationUpdate {
  requested_amount?: number;
  tenure_months?: number;
  loan_purpose?: LoanPurpose;
  pan_number?: string;
  aadhaar_last_four?: string;
  full_name?: string;
  date_of_birth?: string;
  mobile_number?: string;
  email?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  pincode?: string;
  employment_type?: EmploymentType;
  employer_name?: string;
  designation?: string;
  employment_tenure_months?: number;
  gross_monthly_income?: number;
  net_monthly_income?: number;
  existing_emi_amount?: number;
  credit_card_obligations?: number;
  bank_name?: string;
  account_number?: string;
  ifsc_code?: string;
  account_type?: AccountType;
}
export interface ApplicationResponse {
  id: string;
  reference_number: string;
  status: ApplicationStatus;
  requested_amount: number;
  approved_amount: number | null;
  tenure_months: number;
  interest_rate: number | null;
  loan_purpose: string;
  pan_number: string;
  full_name: string;
  email: string;
  mobile_number: string;
  employment_type: string;
  gross_monthly_income: number;
  net_monthly_income: number;
  existing_emi_amount: number;
  completion_percentage: number;
  decision: Decision | null;
  rejection_reason: string | null;
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ApplicationListResponse {
  items: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface ApplicationListParams {
  status?: ApplicationStatus;
  page?: number;
  page_size?: number;
}
export interface CreditCheckResponse {
  id: string;
  application_id: string;
  credit_score: number;
  score_range: ScoreRange;
  bureau_name: string;
  dti_ratio: number;
  foir_ratio: number;
  decision: Decision;
  decision_reason: string;
  report_url: string | null;
  checked_at: string;
}
export interface DocumentCreate {
  application_id: string;
  document_type: DocumentType;
  file_name: string;
  file_size: number;
  content_type: ContentType;
  file_data: string;
}
export interface DocumentUpdate {
  file_name: string;
  file_size: number;
  content_type: ContentType;
  file_data: string;
}
export interface DocumentResponse {
  id: string;
  application_id: string;
  document_type: DocumentType;
  file_name: string;
  file_size: number;
  content_type: string;
  status: DocumentStatus;
  rejection_reason: string | null;
  download_url: string | null;
  uploaded_at: string;
  verified_at: string | null;
}
export interface DocumentListResponse {
  items: DocumentResponse[];
  total: number;
}
export interface DocumentListParams {
  application_id: string;
  status?: DocumentStatus;
  document_type?: DocumentType;
}
export interface LoanResponse {
  id: string;
  loan_account_number: string;
  application_id: string;
  principal_amount: number;
  interest_rate: number;
  tenure_months: number;
  emi_amount: number;
  disbursement_date: string;
  first_emi_date: string;
  next_emi_date: string;
  outstanding_principal: number;
  total_paid: number;
  emis_paid: number;
  emis_remaining: number;
  status: LoanStatus;
  is_overdue: boolean;
  overdue_amount: number | null;
  overdue_days: number | null;
  created_at: string;
}
export interface LoanListResponse {
  items: LoanResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface LoanListParams {
  status?: LoanStatus;
  page?: number;
  page_size?: number;
}
export interface EMIScheduleItem {
  emi_number: number;
  due_date: string;
  principal_component: number;
  interest_component: number;
  total_emi: number;
  outstanding_balance: number;
  status: EMIStatus;
}
export interface EMIScheduleResponse {
  loan_id: string;
  total_emis: number;
  emi_amount: number;
  next_emi_date: string;
  next_emi_amount: number;
  schedule: EMIScheduleItem[];
}
export interface ForeclosureQuote {
  loan_id: string;
  outstanding_principal: number;
  accrued_interest: number;
  foreclosure_charges: number;
  total_payable: number;
  valid_until: string;
  calculated_at: string;
}
export interface PaymentResponse {
  id: string;
  loan_id: string;
  emi_number: number;
  due_date: string;
  payment_date: string | null;
  emi_amount: number;
  principal_paid: number;
  interest_paid: number;
  late_fee: number | null;
  total_paid: number | null;
  status: PaymentStatus;
  payment_mode: PaymentMode | null;
  transaction_ref: string | null;
  receipt_url: string | null;
}
export interface PaymentSummary {
  total_paid: number;
  principal_paid: number;
  interest_paid: number;
  outstanding_principal: number;
  next_emi_date: string;
  next_emi_amount: number;
}
export interface PaymentListResponse {
  items: PaymentResponse[];
  total: number;
  page: number;
  page_size: number;
  summary: PaymentSummary;
}
export interface PaymentListParams {
  loan_id: string;
  status?: PaymentStatus;
  from_date?: string;
  to_date?: string;
  page?: number;
  page_size?: number;
}
export interface ReceiptResponse {
  download_url: string;
}
export interface StatementResponse {
  download_url: string;
}