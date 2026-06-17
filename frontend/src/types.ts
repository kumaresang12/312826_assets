export const BORROWER_STATUS_OPTIONS = ['active', 'inactive', 'suspended'] as const;
export type BorrowerStatus = typeof BORROWER_STATUS_OPTIONS[number];
export const EMPLOYMENT_STATUS_OPTIONS = ['employed', 'self_employed', 'unemployed', 'retired'] as const;
export type EmploymentStatus = typeof EMPLOYMENT_STATUS_OPTIONS[number];
export const LOAN_TYPE_OPTIONS = ['personal', 'home', 'auto'] as const;
export type LoanType = typeof LOAN_TYPE_OPTIONS[number];
export const APPLICATION_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'disbursed'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const PAYMENT_STATUS_OPTIONS = ['scheduled', 'processing', 'completed', 'failed', 'retry_pending'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];
export const PAYMENT_TYPE_OPTIONS = ['emi', 'prepayment', 'penalty'] as const;
export type PaymentType = typeof PAYMENT_TYPE_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['id_proof', 'income_proof', 'address_proof', 'bank_statement', 'loan_agreement', 'signed_agreement'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const DOCUMENT_STATUS_OPTIONS = ['pending', 'verified', 'rejected'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];
export const VERIFICATION_STATUS_OPTIONS = ['verified', 'rejected'] as const;
export type VerificationStatus = typeof VERIFICATION_STATUS_OPTIONS[number];
export interface Borrower {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  ssn_last_four: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state: string;
  zip_code: string;
  employment_status: EmploymentStatus;
  annual_income: number;
  credit_score: number | null;
  status: BorrowerStatus;
  created_at: string;
  updated_at: string;
}
export interface BorrowerCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  ssn_last_four: string;
  address_line1: string;
  address_line2?: string | null;
  city: string;
  state: string;
  zip_code: string;
  employment_status: EmploymentStatus;
  annual_income: number;
}
export interface BorrowerUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  address_line1?: string;
  address_line2?: string | null;
  city?: string;
  state?: string;
  zip_code?: string;
  employment_status?: EmploymentStatus;
  annual_income?: number;
  status?: BorrowerStatus;
}
export interface BorrowerListParams {
  search?: string;
  status?: BorrowerStatus;
  sort_by?: 'created_at' | 'last_name' | 'credit_score';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface BorrowerListResponse {
  items: Borrower[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface LoanApplication {
  id: string;
  application_number: string;
  borrower_id: string;
  loan_type: LoanType;
  amount_requested: number;
  amount_approved: number | null;
  term_months: number;
  interest_rate: number | null;
  monthly_payment: number | null;
  purpose: string;
  status: ApplicationStatus;
  credit_score_at_application: number | null;
  debt_to_income_ratio: number | null;
  rejection_reason: string | null;
  approved_by: string | null;
  approved_at: string | null;
  disbursed_at: string | null;
  borrower?: Borrower;
  created_at: string;
  updated_at: string;
}
export interface LoanApplicationCreate {
  borrower_id: string;
  loan_type: LoanType;
  amount_requested: number;
  term_months: number;
  purpose: string;
}
export interface LoanApplicationUpdate {
  amount_requested?: number;
  term_months?: number;
  purpose?: string;
}
export interface LoanApplicationListParams {
  search?: string;
  borrower_id?: string;
  loan_type?: LoanType;
  status?: ApplicationStatus;
  sort_by?: 'created_at' | 'amount_requested' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface LoanApplicationListResponse {
  items: LoanApplication[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface LoanApprovalRequest {
  amount_approved: number;
  interest_rate: number;
  approved_by: string;
}
export interface LoanRejectionRequest {
  rejection_reason: string;
}
export interface Payment {
  id: string;
  payment_number: string;
  loan_application_id: string;
  payment_type: PaymentType;
  amount: number;
  principal_amount: number;
  interest_amount: number;
  due_date: string;
  paid_date: string | null;
  status: PaymentStatus;
  retry_count: number;
  failure_reason: string | null;
  transaction_reference: string | null;
  loan_application?: LoanApplication;
  created_at: string;
  updated_at: string;
}
export interface PaymentCreate {
  loan_application_id: string;
  payment_type: PaymentType;
  amount: number;
  principal_amount: number;
  interest_amount: number;
  due_date: string;
}
export interface PaymentUpdate {
  status?: PaymentStatus;
  paid_date?: string | null;
  failure_reason?: string | null;
  transaction_reference?: string | null;
}
export interface PaymentListParams {
  loan_application_id?: string;
  status?: PaymentStatus;
  payment_type?: PaymentType;
  sort_by?: 'due_date' | 'amount' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PaymentListResponse {
  items: Payment[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface Document {
  id: string;
  borrower_id: string;
  loan_application_id: string | null;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  file_size_bytes: number;
  mime_type: string;
  status: DocumentStatus;
  verification_notes: string | null;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface DocumentCreate {
  borrower_id: string;
  loan_application_id?: string | null;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  file_size_bytes: number;
  mime_type: string;
}
export interface DocumentUpdate {
  document_type?: DocumentType;
  file_name?: string;
  file_url?: string;
}
export interface DocumentListParams {
  loan_application_id?: string;
  borrower_id?: string;
  document_type?: DocumentType;
  status?: DocumentStatus;
  sort_by?: 'created_at' | 'document_type';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DocumentListResponse {
  items: Document[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DocumentVerificationRequest {
  status: VerificationStatus;
  verification_notes?: string | null;
  verified_by: string;
}
export interface DashboardStats {
  total_borrowers: number;
  total_applications: number;
  pending_applications: number;
  approved_applications: number;
  rejected_applications: number;
  total_disbursed_amount: number;
  total_outstanding_amount: number;
  overdue_payments_count: number;
  payments_due_this_week: number;
  applications_by_type: {
    personal: number;
    home: number;
    auto: number;
  };
}