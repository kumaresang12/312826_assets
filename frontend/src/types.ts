export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface CustomerRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  address?: string;
  employment_status?: EmploymentStatus;
  annual_income?: number;
}

export interface CustomerResponse {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  address?: string;
  employment_status?: EmploymentStatus;
  annual_income?: number;
  status: CustomerStatus;
  created_at: string;
  updated_at: string;
}

export interface LoanRequest {
  customer_id: string;
  product_type: ProductType;
  amount: number;
  purpose: string;
  term_months?: number;
  requested_rate?: number;
}

export interface LoanUpdateRequest {
  status?: LoanStatus;
  approved_amount?: number;
  approved_rate?: number;
  term_months?: number;
}

export interface LoanResponse {
  id: string;
  loan_number: string;
  customer_id: string;
  product_type: ProductType;
  amount: number;
  approved_amount?: number;
  purpose: string;
  term_months?: number;
  requested_rate?: number;
  approved_rate?: number;
  status: LoanStatus;
  disbursement_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface EMIInstallment {
  installment_number: number;
  due_date: string;
  emi_amount: number;
  principal: number;
  interest: number;
  outstanding_balance: number;
  payment_status?: EMIPaymentStatus;
}

export interface PaymentRequest {
  loan_id: string;
  amount: number;
  payment_method: PaymentMethod;
  payment_reference?: string;
}

export interface PaymentResponse {
  id: string;
  payment_number: string;
  loan_id: string;
  amount: number;
  payment_method: PaymentMethod;
  payment_reference?: string;
  status: PaymentStatus;
  transaction_id?: string;
  processed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentRequest {
  customer_id: string;
  loan_id?: string;
  document_type: DocumentType;
  filename: string;
  file_data: string;
  description?: string;
}

export interface DocumentResponse {
  id: string;
  customer_id: string;
  loan_id?: string;
  document_type: DocumentType;
  filename: string;
  file_size?: number;
  description?: string;
  status: DocumentStatus;
  created_at: string;
  updated_at: string;
}

export interface CustomerListParams {
  search?: string;
  status?: CustomerStatus;
  page?: number;
  page_size?: number;
}

export interface CustomerListResponse {
  customers: CustomerResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface LoanListParams {
  customer_id?: string;
  status?: LoanStatus;
  product_type?: ProductType;
  page?: number;
  page_size?: number;
}

export interface LoanListResponse {
  loans: LoanResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface PaymentListParams {
  loan_id?: string;
  customer_id?: string;
  status?: PaymentStatus;
  page?: number;
  page_size?: number;
}

export interface PaymentListResponse {
  payments: PaymentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DocumentListParams {
  customer_id?: string;
  loan_id?: string;
  document_type?: DocumentType;
  page?: number;
  page_size?: number;
}

export interface DocumentListResponse {
  documents: DocumentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface EMIScheduleResponse {
  loan_id: string;
  schedule: EMIInstallment[];
}

export interface HealthResponse {
  status: string;
}

export const CUSTOMER_STATUS_OPTIONS = ['active', 'inactive', 'pending'] as const;
export type CustomerStatus = typeof CUSTOMER_STATUS_OPTIONS[number];

export const EMPLOYMENT_STATUS_OPTIONS = ['employed', 'self_employed', 'unemployed', 'retired'] as const;
export type EmploymentStatus = typeof EMPLOYMENT_STATUS_OPTIONS[number];

export const LOAN_STATUS_OPTIONS = ['pending', 'approved', 'disbursed', 'active', 'closed', 'defaulted'] as const;
export type LoanStatus = typeof LOAN_STATUS_OPTIONS[number];

export const PRODUCT_TYPE_OPTIONS = ['personal', 'home', 'auto', 'sme'] as const;
export type ProductType = typeof PRODUCT_TYPE_OPTIONS[number];

export const PAYMENT_STATUS_OPTIONS = ['pending', 'completed', 'failed', 'cancelled'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];

export const PAYMENT_METHOD_OPTIONS = ['bank_transfer', 'debit_card', 'credit_card', 'upi'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];

export const DOCUMENT_TYPE_OPTIONS = ['identity', 'income', 'address', 'bank_statement', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const DOCUMENT_STATUS_OPTIONS = ['uploaded', 'processing', 'verified', 'rejected'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];

export const EMI_PAYMENT_STATUS_OPTIONS = ['pending', 'paid', 'overdue'] as const;
export type EMIPaymentStatus = typeof EMI_PAYMENT_STATUS_OPTIONS[number];