export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface LoanRequest {
  customer_id: string;
  product_type: ProductType;
  requested_amount: number;
  term_months?: number;
  purpose: string;
  employment_income?: number;
  other_income?: number;
  collateral_value?: number;
}

export interface LoanResponse {
  id: string;
  loan_number: string;
  customer_id: string;
  customer_name: string;
  product_type: ProductType;
  requested_amount: number;
  approved_amount: number | null;
  interest_rate: number | null;
  term_months: number;
  purpose: string;
  status: LoanStatus;
  employment_income: number;
  other_income: number;
  collateral_value: number;
  credit_score: number | null;
  created_at: string;
  updated_at: string;
}

export interface CustomerRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  ssn: string;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  employer?: string;
  job_title?: string;
}

export interface CustomerResponse {
  id: string;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  ssn: string;
  address: string;
  city: string;
  state: string;
  zip_code: string;
  employer: string;
  job_title: string;
  created_at: string;
  updated_at: string;
}

export interface DocumentRequest {
  loan_id: string;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  description?: string;
}

export interface DocumentResponse {
  id: string;
  loan_id: string;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  description: string;
  status: DocumentStatus;
  verification_notes: string | null;
  uploaded_at: string;
  verified_at: string | null;
}

export interface PaymentRequest {
  loan_id: string;
  amount: number;
  payment_date: string;
  payment_method?: PaymentMethod;
  reference_number?: string;
}

export interface PaymentResponse {
  id: string;
  loan_id: string;
  loan_number: string;
  amount: number;
  payment_date: string;
  due_date: string;
  payment_method: PaymentMethod;
  reference_number: string;
  status: PaymentStatus;
  principal_amount: number;
  interest_amount: number;
  created_at: string;
  processed_at: string | null;
}

export interface LoansListResponse {
  loans: LoanResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CustomersListResponse {
  customers: CustomerResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DocumentsListResponse {
  documents: DocumentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface PaymentsListResponse {
  payments: PaymentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DashboardStats {
  total_loans: number;
  pending_reviews: number;
  approved_today: number;
  total_disbursed: number;
  overdue_payments: number;
  collections_due: number;
}

export interface LoansListParams {
  status?: LoanStatus;
  product_type?: ProductType;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface CustomersListParams {
  search?: string;
  page?: number;
  page_size?: number;
}

export interface DocumentsListParams {
  loan_id?: string;
  document_type?: DocumentType;
  status?: DocumentStatus;
  page?: number;
  page_size?: number;
}

export interface PaymentsListParams {
  loan_id?: string;
  status?: PaymentStatus[];
  page?: number;
  page_size?: number;
}

export interface DocumentUpdateRequest {
  status: DocumentStatus;
  verification_notes?: string;
}

export const LOAN_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'disbursed', 'closed'] as const;
export type LoanStatus = typeof LOAN_STATUS_OPTIONS[number];

export const PRODUCT_TYPE_OPTIONS = ['personal', 'home', 'auto', 'sme'] as const;
export type ProductType = typeof PRODUCT_TYPE_OPTIONS[number];

export const DOCUMENT_TYPE_OPTIONS = ['identity', 'income', 'bank_statement', 'collateral', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const DOCUMENT_STATUS_OPTIONS = ['pending', 'verified', 'rejected'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];

export const PAYMENT_METHOD_OPTIONS = ['ach', 'wire', 'check', 'cash'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];

export const PAYMENT_STATUS_OPTIONS = ['pending', 'paid', 'overdue', 'failed'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];

export interface HealthCheck {
  status: string;
}