export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface PaginationResponse {
  page: number;
  page_size: number;
  total_count: number;
  total_pages: number;
}

export interface ApplicationRequest {
  loan_type: 'personal' | 'home' | 'auto' | 'business';
  loan_amount: number;
  tenure_months: number;
  purpose: string;
  personal_info?: {
    first_name?: string;
    last_name?: string;
    date_of_birth?: string;
    phone?: string;
    email?: string;
    address?: string;
  };
  employment_info?: {
    employment_type?: 'salaried' | 'self_employed' | 'business';
    employer_name?: string;
    monthly_income?: number;
    work_experience_years?: number;
  };
  financial_info?: {
    monthly_expenses?: number;
    existing_loans?: number;
    bank_account_number?: string;
    ifsc_code?: string;
  };
}

export interface ApplicationResponse {
  id: string;
  loan_type: 'personal' | 'home' | 'auto' | 'business';
  loan_amount: number;
  tenure_months: number;
  purpose: string;
  status: 'draft' | 'submitted' | 'document_review' | 'credit_check' | 'underwriting' | 'approved' | 'rejected' | 'agreement_signing' | 'disbursed' | 'active' | 'repayment' | 'closed';
  application_number: string;
  interest_rate: number | null;
  emi_amount: number | null;
  approval_date: string | null;
  disbursement_date: string | null;
  personal_info: Record<string, unknown> | null;
  employment_info: Record<string, unknown> | null;
  financial_info: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentRequest {
  application_id: string;
  document_type: 'identity' | 'income' | 'address' | 'bank_statement' | 'collateral' | 'other';
  file_name: string;
  file_content: string;
  file_size?: number;
  mime_type?: 'application/pdf' | 'image/jpeg' | 'image/png' | 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' | 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
}

export interface DocumentResponse {
  id: string;
  application_id: string;
  document_type: 'identity' | 'income' | 'address' | 'bank_statement' | 'collateral' | 'other';
  file_name: string;
  file_size: number;
  mime_type: string;
  status: 'uploaded' | 'processing' | 'verified' | 'rejected';
  s3_url: string | null;
  verification_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaymentRequest {
  application_id: string;
  payment_type: 'emi' | 'prepayment' | 'processing_fee' | 'late_fee';
  amount: number;
  due_date?: string;
  description?: string;
}

export interface PaymentResponse {
  id: string;
  application_id: string;
  payment_type: 'emi' | 'prepayment' | 'processing_fee' | 'late_fee';
  amount: number;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  due_date: string | null;
  paid_date: string | null;
  stripe_payment_intent_id: string | null;
  transaction_id: string | null;
  receipt_url: string | null;
  description: string | null;
  principal_amount: number | null;
  interest_amount: number | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationListParams {
  status?: 'draft' | 'submitted' | 'document_review' | 'credit_check' | 'underwriting' | 'approved' | 'rejected' | 'agreement_signing' | 'disbursed' | 'active' | 'repayment' | 'closed';
  loan_type?: 'personal' | 'home' | 'auto' | 'business';
  page?: number;
  page_size?: number;
  sort_by?: 'created_at' | 'updated_at' | 'loan_amount' | 'status';
  order?: 'asc' | 'desc';
}

export interface ApplicationListResponse {
  data: ApplicationResponse[];
  pagination: PaginationResponse;
}

export interface DocumentListParams {
  application_id?: string;
  document_type?: 'identity' | 'income' | 'address' | 'bank_statement' | 'collateral' | 'other';
  status?: 'uploaded' | 'processing' | 'verified' | 'rejected';
  page?: number;
  page_size?: number;
}

export interface DocumentListResponse {
  data: DocumentResponse[];
  pagination: PaginationResponse;
}

export interface PaymentListParams {
  application_id?: string;
  status?: 'pending' | 'completed' | 'failed' | 'refunded';
  payment_type?: 'emi' | 'prepayment' | 'processing_fee' | 'late_fee';
  page?: number;
  page_size?: number;
}

export interface PaymentListResponse {
  data: PaymentResponse[];
  pagination: PaginationResponse;
}

export interface CreditCheckRequest {
  consent_given: boolean;
}

export interface CreditCheckResponse {
  status: string;
  check_id: string;
}

export interface EMICalculationRequest {
  loan_amount: number;
  tenure_months: number;
  interest_rate: number;
}

export interface EMICalculationResponse {
  emi_amount: number;
  total_interest: number;
  total_amount: number;
}

export interface PaymentProcessRequest {
  stripe_token: string;
  payment_method?: 'card' | 'netbanking' | 'upi';
}

export interface PaymentProcessResponse {
  status: 'completed' | 'failed';
  transaction_id: string;
  receipt_url: string | null;
}

export interface HealthResponse {
  status: string;
}

export const LOAN_TYPE_OPTIONS = ['personal', 'home', 'auto', 'business'] as const;
export type LoanType = typeof LOAN_TYPE_OPTIONS[number];

export const APPLICATION_STATUS_OPTIONS = ['draft', 'submitted', 'document_review', 'credit_check', 'underwriting', 'approved', 'rejected', 'agreement_signing', 'disbursed', 'active', 'repayment', 'closed'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];

export const DOCUMENT_TYPE_OPTIONS = ['identity', 'income', 'address', 'bank_statement', 'collateral', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const DOCUMENT_STATUS_OPTIONS = ['uploaded', 'processing', 'verified', 'rejected'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];

export const PAYMENT_TYPE_OPTIONS = ['emi', 'prepayment', 'processing_fee', 'late_fee'] as const;
export type PaymentType = typeof PAYMENT_TYPE_OPTIONS[number];

export const PAYMENT_STATUS_OPTIONS = ['pending', 'completed', 'failed', 'refunded'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];

export const EMPLOYMENT_TYPE_OPTIONS = ['salaried', 'self_employed', 'business'] as const;
export type EmploymentType = typeof EMPLOYMENT_TYPE_OPTIONS[number];

export const SORT_BY_OPTIONS = ['created_at', 'updated_at', 'loan_amount', 'status'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export const PAYMENT_METHOD_OPTIONS = ['card', 'netbanking', 'upi'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];

export const MIME_TYPE_OPTIONS = ['application/pdf', 'image/jpeg', 'image/png', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'] as const;
export type MimeType = typeof MIME_TYPE_OPTIONS[number];