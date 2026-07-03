export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface CreateCustomerRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  address: string;
  pan_number?: string;
  annual_income?: number;
}

export interface UpdateCustomerRequest {
  first_name?: string;
  last_name?: string;
  phone?: string;
  address?: string;
  annual_income?: number;
  status?: CustomerStatus;
}

export interface CustomerResponse {
  id: string;
  customer_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  address: string;
  pan_number: string;
  annual_income: number;
  status: CustomerStatus;
  credit_score: number | null;
  created_at: string;
  updated_at: string;
}

export interface CustomerListResponse {
  items: CustomerResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface CustomerListParams {
  search?: string;
  status?: CustomerStatus;
  sort_by?: 'name' | 'created_at' | 'email';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface CreateLoanApplicationRequest {
  customer_id: string;
  loan_type: LoanType;
  requested_amount: number;
  tenure_months: number;
  purpose: string;
  employment_type?: EmploymentType;
  monthly_income?: number;
}

export interface UpdateLoanApplicationRequest {
  requested_amount?: number;
  tenure_months?: number;
  purpose?: string;
  employment_type?: EmploymentType;
  monthly_income?: number;
}

export interface LoanApplicationResponse {
  id: string;
  application_number: string;
  customer_id: string;
  customer_name: string;
  loan_type: LoanType;
  requested_amount: number;
  approved_amount: number | null;
  tenure_months: number;
  interest_rate: number | null;
  purpose: string;
  employment_type: EmploymentType;
  monthly_income: number;
  status: LoanApplicationStatus;
  risk_score: number | null;
  remarks: string | null;
  created_at: string;
  updated_at: string;
}

export interface LoanApplicationListResponse {
  items: LoanApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface LoanApplicationListParams {
  customer_id?: string;
  status?: LoanApplicationStatus;
  loan_type?: LoanType;
  sort_by?: 'created_at' | 'amount' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface LoanResponse {
  id: string;
  loan_number: string;
  application_id: string;
  customer_id: string;
  customer_name: string;
  loan_type: LoanType;
  principal_amount: number;
  interest_rate: number;
  tenure_months: number;
  emi_amount: number;
  outstanding_balance: number;
  next_emi_date: string | null;
  status: LoanStatus;
  disbursed_at: string;
  created_at: string;
  updated_at: string;
}

export interface LoanListResponse {
  items: LoanResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface LoanListParams {
  customer_id?: string;
  status?: LoanStatus;
  loan_type?: LoanType;
  sort_by?: 'disbursed_at' | 'amount' | 'next_emi_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface EmiScheduleItem {
  installment_number: number;
  due_date: string;
  principal_amount: number;
  interest_amount: number;
  total_amount: number;
  outstanding_balance: number;
  status: EmiStatus;
}

export interface CreatePaymentRequest {
  loan_id: string;
  amount: number;
  payment_type: PaymentType;
  payment_method: PaymentMethod;
  reference_number?: string;
  remarks?: string;
}

export interface PaymentResponse {
  id: string;
  payment_number: string;
  loan_id: string;
  loan_number: string;
  customer_id: string;
  customer_name: string;
  amount: number;
  payment_type: PaymentType;
  payment_method: PaymentMethod;
  status: PaymentStatus;
  reference_number: string | null;
  transaction_id: string | null;
  due_date: string | null;
  paid_at: string | null;
  remarks: string | null;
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

export interface PaymentListParams {
  loan_id?: string;
  customer_id?: string;
  status?: PaymentStatus;
  payment_type?: PaymentType;
  sort_by?: 'created_at' | 'amount' | 'due_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export const CUSTOMER_STATUS_OPTIONS = ['active', 'inactive', 'blocked'] as const;
export type CustomerStatus = typeof CUSTOMER_STATUS_OPTIONS[number];

export const LOAN_TYPE_OPTIONS = ['personal', 'home', 'auto', 'sme'] as const;
export type LoanType = typeof LOAN_TYPE_OPTIONS[number];

export const EMPLOYMENT_TYPE_OPTIONS = ['salaried', 'self_employed', 'business'] as const;
export type EmploymentType = typeof EMPLOYMENT_TYPE_OPTIONS[number];

export const LOAN_APPLICATION_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'disbursed'] as const;
export type LoanApplicationStatus = typeof LOAN_APPLICATION_STATUS_OPTIONS[number];

export const LOAN_STATUS_OPTIONS = ['active', 'overdue', 'closed', 'defaulted'] as const;
export type LoanStatus = typeof LOAN_STATUS_OPTIONS[number];

export const EMI_STATUS_OPTIONS = ['pending', 'paid', 'overdue', 'partial'] as const;
export type EmiStatus = typeof EMI_STATUS_OPTIONS[number];

export const PAYMENT_TYPE_OPTIONS = ['emi', 'prepayment', 'penalty', 'other'] as const;
export type PaymentType = typeof PAYMENT_TYPE_OPTIONS[number];

export const PAYMENT_METHOD_OPTIONS = ['bank_transfer', 'upi', 'card', 'cash'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];

export const PAYMENT_STATUS_OPTIONS = ['pending', 'completed', 'failed', 'refunded'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];