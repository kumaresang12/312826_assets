export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  pan_number: string;
  address: string | null;
  annual_income: number | null;
  employment_type: EmploymentType | null;
  status: CustomerStatus;
  created_at: string;
  updated_at: string;
}

export interface CustomerCreate {
  name: string;
  email: string;
  phone: string;
  pan_number: string;
  address?: string | null;
  annual_income?: number | null;
  employment_type?: EmploymentType | null;
}

export interface CustomerUpdate {
  name?: string;
  email?: string;
  phone?: string;
  address?: string | null;
  annual_income?: number | null;
  employment_type?: EmploymentType | null;
  status?: CustomerStatus;
}

export interface CustomerListParams {
  search?: string;
  status?: CustomerStatus;
  sort_by?: 'name' | 'created_at' | 'email';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface CustomerListResponse {
  data: Customer[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface LoanApplication {
  id: string;
  application_number: string;
  customer_id: string;
  loan_type: LoanType;
  requested_amount: number;
  tenure_months: number;
  purpose: string | null;
  status: ApplicationStatus;
  approved_amount: number | null;
  interest_rate: number | null;
  risk_score: number | null;
  rejection_reason: string | null;
  conditions: string | null;
  created_at: string;
  updated_at: string;
}

export interface LoanApplicationCreate {
  customer_id: string;
  loan_type: LoanType;
  requested_amount: number;
  tenure_months: number;
  purpose?: string | null;
}

export interface LoanApplicationUpdate {
  requested_amount?: number;
  tenure_months?: number;
  purpose?: string | null;
}

export interface LoanApplicationListParams {
  customer_id?: string;
  status?: ApplicationStatus[];
  loan_type?: LoanType[];
  sort_by?: 'created_at' | 'amount' | 'application_number';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface LoanApplicationListResponse {
  data: LoanApplication[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface Loan {
  id: string;
  loan_number: string;
  customer_id: string;
  loan_type: LoanType;
  principal_amount: number;
  interest_rate: number;
  tenure_months: number;
  emi_amount: number;
  outstanding_balance: number;
  next_emi_date: string | null;
  status: LoanStatus;
  disbursement_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface LoanListParams {
  customer_id?: string;
  status?: LoanStatus;
  loan_type?: LoanType[];
  sort_by?: 'created_at' | 'amount' | 'loan_number';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface LoanListResponse {
  data: Loan[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface Payment {
  id: string;
  loan_id: string;
  amount: number;
  payment_date: string;
  payment_type: PaymentType;
  payment_method: PaymentMethod | null;
  status: PaymentStatus;
  transaction_id: string | null;
  created_at: string;
}

export interface PaymentCreate {
  amount: number;
  payment_date: string;
  payment_type: PaymentType;
  payment_method?: PaymentMethod | null;
  transaction_id?: string | null;
}

export interface PaymentListResponse {
  data: Payment[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardStats {
  total_customers: number;
  active_loans: number;
  pending_applications: number;
  total_disbursed: number;
  overdue_payments: number;
  collection_rate: number;
}

export interface ApprovalRequest {
  approved_amount: number;
  interest_rate: number;
  tenure_months: number;
  conditions?: string | null;
}

export interface RejectionRequest {
  rejection_reason: string;
}

export const CUSTOMER_STATUS_OPTIONS = ['active', 'inactive', 'suspended'] as const;
export type CustomerStatus = typeof CUSTOMER_STATUS_OPTIONS[number];

export const EMPLOYMENT_TYPE_OPTIONS = ['salaried', 'self_employed', 'business'] as const;
export type EmploymentType = typeof EMPLOYMENT_TYPE_OPTIONS[number];

export const APPLICATION_STATUS_OPTIONS = ['submitted', 'under_review', 'approved', 'rejected', 'disbursed'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];

export const LOAN_TYPE_OPTIONS = ['personal', 'home', 'auto', 'sme'] as const;
export type LoanType = typeof LOAN_TYPE_OPTIONS[number];

export const LOAN_STATUS_OPTIONS = ['active', 'closed', 'defaulted'] as const;
export type LoanStatus = typeof LOAN_STATUS_OPTIONS[number];

export const PAYMENT_TYPE_OPTIONS = ['emi', 'prepayment', 'penalty', 'late_fee'] as const;
export type PaymentType = typeof PAYMENT_TYPE_OPTIONS[number];

export const PAYMENT_METHOD_OPTIONS = ['auto_debit', 'online', 'cheque', 'cash'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];

export const PAYMENT_STATUS_OPTIONS = ['pending', 'completed', 'failed'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];

export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];