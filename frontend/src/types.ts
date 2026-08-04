export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface CustomerRequest {
  name: string;
  email: string;
  phone: string;
  customer_type: CustomerType;
  date_of_birth?: string | null;
  address?: string | null;
  annual_income?: number | null;
  employment_type?: EmploymentType | null;
  pan_number?: string | null;
}

export interface CustomerResponse {
  id: string;
  name: string;
  email: string;
  phone: string;
  customer_type: CustomerType;
  date_of_birth?: string | null;
  address?: string | null;
  annual_income?: number | null;
  employment_type?: EmploymentType | null;
  pan_number?: string | null;
  kyc_status: KYCStatus;
  credit_score?: number | null;
  created_at: string;
  updated_at: string;
}

export interface LoanApplicationRequest {
  customer_id: string;
  loan_type: LoanType;
  requested_amount: number;
  purpose: string;
  tenure_months: number;
  monthly_income?: number | null;
  existing_emi?: number | null;
  collateral_details?: string | null;
}

export interface LoanApplicationResponse {
  id: string;
  customer_id: string;
  application_number: string;
  loan_type: LoanType;
  requested_amount: number;
  approved_amount?: number | null;
  purpose: string;
  tenure_months: number;
  interest_rate?: number | null;
  monthly_income?: number | null;
  existing_emi?: number | null;
  collateral_details?: string | null;
  status: ApplicationStatus;
  risk_score?: number | null;
  customer_name: string;
  created_at: string;
  updated_at: string;
}

export interface LoanResponse {
  id: string;
  customer_id: string;
  application_id: string;
  loan_number: string;
  loan_type: LoanType;
  principal_amount: number;
  interest_rate: number;
  tenure_months: number;
  emi_amount: number;
  outstanding_balance: number;
  next_due_date?: string | null;
  status: LoanStatus;
  customer_name: string;
  disbursed_at: string;
  created_at: string;
  updated_at: string;
}

export interface PaymentRequest {
  amount: number;
  payment_method: PaymentMethod;
  transaction_reference?: string | null;
  notes?: string | null;
}

export interface PaymentResponse {
  id: string;
  loan_id: string;
  amount: number;
  payment_method: PaymentMethod;
  transaction_reference?: string | null;
  status: PaymentStatus;
  principal_amount: number;
  interest_amount: number;
  notes?: string | null;
  payment_date: string;
  created_at: string;
}

export interface EMIScheduleResponse {
  installment_number: number;
  due_date: string;
  emi_amount: number;
  principal_amount: number;
  interest_amount: number;
  outstanding_balance: number;
  status: EMIStatus;
  payment_date?: string | null;
}

export interface CustomerListParams {
  search?: string;
  kyc_status?: KYCStatus;
  customer_type?: CustomerType;
  sort_by?: 'name' | 'created_at' | 'kyc_status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface CustomerListResponse {
  customers: CustomerResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface LoanApplicationListParams {
  search?: string;
  loan_type?: LoanType;
  status?: ApplicationStatus;
  customer_id?: string;
  sort_by?: 'created_at' | 'amount' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface LoanApplicationListResponse {
  applications: LoanApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface LoanListParams {
  search?: string;
  loan_type?: LoanType;
  status?: LoanStatus;
  customer_id?: string;
  sort_by?: 'disbursed_at' | 'amount' | 'next_due_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface LoanListResponse {
  loans: LoanResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface PaymentListResponse {
  payments: PaymentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ScheduleResponse {
  schedule: EMIScheduleResponse[];
}

export interface DashboardStats {
  total_customers: number;
  active_loans: number;
  pending_applications: number;
  total_disbursed: number;
  overdue_amount: number;
  collection_rate: number;
}

export interface CreditScoreResponse {
  credit_score: number;
  bureau: CreditBureau;
  checked_at: string;
}

export interface ApprovalRequest {
  approved_amount: number;
  interest_rate: number;
  tenure_months: number;
  comments?: string;
}

export interface RejectionRequest {
  reason: string;
}

export const CUSTOMER_TYPE_OPTIONS = ['individual', 'business'] as const;
export type CustomerType = typeof CUSTOMER_TYPE_OPTIONS[number];

export const KYC_STATUS_OPTIONS = ['pending', 'verified', 'rejected'] as const;
export type KYCStatus = typeof KYC_STATUS_OPTIONS[number];

export const EMPLOYMENT_TYPE_OPTIONS = ['salaried', 'self_employed', 'business', 'retired'] as const;
export type EmploymentType = typeof EMPLOYMENT_TYPE_OPTIONS[number];

export const LOAN_TYPE_OPTIONS = ['personal', 'home', 'auto', 'sme'] as const;
export type LoanType = typeof LOAN_TYPE_OPTIONS[number];

export const APPLICATION_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'disbursed'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];

export const LOAN_STATUS_OPTIONS = ['active', 'overdue', 'closed', 'defaulted'] as const;
export type LoanStatus = typeof LOAN_STATUS_OPTIONS[number];

export const PAYMENT_METHOD_OPTIONS = ['cash', 'cheque', 'bank_transfer', 'online', 'auto_debit'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];

export const PAYMENT_STATUS_OPTIONS = ['pending', 'completed', 'failed'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];

export const EMI_STATUS_OPTIONS = ['pending', 'paid', 'overdue'] as const;
export type EMIStatus = typeof EMI_STATUS_OPTIONS[number];

export const CREDIT_BUREAU_OPTIONS = ['CIBIL', 'Equifax', 'Experian'] as const;
export type CreditBureau = typeof CREDIT_BUREAU_OPTIONS[number];

export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];

export const PERIOD_OPTIONS = ['7d', '30d', '90d', '1y'] as const;
export type Period = typeof PERIOD_OPTIONS[number];