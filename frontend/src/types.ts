export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface CustomerRequest {
  name: string;
  email: string;
  phone: string;
  pan_number: string;
  aadhaar_number: string;
  date_of_birth: string;
  annual_income: number;
  employment_type: 'salaried' | 'self_employed' | 'business_owner' | 'retired';
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  status?: 'active' | 'inactive' | 'blocked';
}

export interface CustomerResponse extends CustomerRequest {
  id: string;
  customer_number: string;
  cibil_score: number | null;
  created_at: string;
  updated_at: string;
}

export interface LoanApplicationRequest {
  customer_id: string;
  requested_amount: number;
  tenure_months: number;
  purpose: 'home_loan' | 'personal_loan' | 'business_loan' | 'education_loan' | 'vehicle_loan';
  monthly_income: number;
  existing_emi?: number;
}

export interface LoanApplicationResponse extends LoanApplicationRequest {
  id: string;
  application_number: string;
  status: 'pending' | 'approved' | 'rejected' | 'disbursed';
  risk_tier: 'green' | 'yellow' | 'red';
  cibil_score: number | null;
  approved_amount: number | null;
  approved_rate: number | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface LoanResponse {
  id: string;
  loan_number: string;
  customer_id: string;
  application_id: string;
  principal_amount: number;
  interest_rate: number;
  tenure_months: number;
  emi_amount: number;
  outstanding_balance: number;
  next_due_date: string | null;
  status: 'active' | 'closed' | 'overdue' | 'defaulted';
  disbursement_date: string | null;
  maturity_date: string;
  calculation_method: 'fixed_rate' | 'reducing_balance';
  created_at: string;
  updated_at: string;
}

export interface EMIScheduleResponse {
  emi_number: number;
  due_date: string;
  principal_amount: number;
  interest_amount: number;
  total_emi: number;
  outstanding_balance: number;
  payment_status: 'pending' | 'paid' | 'overdue' | 'partial';
  paid_amount: number;
  payment_date: string | null;
}

export interface PaymentRequest {
  loan_id: string;
  amount: number;
  payment_method: 'bank_transfer' | 'cash' | 'cheque' | 'online' | 'nach';
  payment_type?: 'emi' | 'prepayment' | 'penalty' | 'foreclosure';
  reference_number?: string;
  payment_date?: string;
  notes?: string;
}

export interface PaymentResponse extends PaymentRequest {
  id: string;
  payment_number: string;
  status: 'success' | 'failed' | 'pending';
  principal_allocated: number;
  interest_allocated: number;
  penalty_allocated: number;
  processed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DashboardStatsResponse {
  total_customers: number;
  active_loans: number;
  total_disbursed: number;
  outstanding_amount: number;
  overdue_loans: number;
  overdue_amount: number;
  pending_applications: number;
  collections_this_month: number;
}

export interface CustomerListParams {
  search?: string;
  status?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}

export interface CustomerListResponse {
  items: CustomerResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface LoanApplicationListParams {
  status?: string;
  customer_id?: string;
  risk_tier?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}

export interface LoanApplicationListResponse {
  items: LoanApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface LoanListParams {
  customer_id?: string;
  status?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}

export interface LoanListResponse {
  items: LoanResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface PaymentListParams {
  loan_id?: string;
  customer_id?: string;
  status?: string;
  payment_type?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}

export interface PaymentListResponse {
  items: PaymentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export const CUSTOMER_STATUS_OPTIONS = ['active', 'inactive', 'blocked'] as const;
export type CustomerStatus = typeof CUSTOMER_STATUS_OPTIONS[number];

export const EMPLOYMENT_TYPE_OPTIONS = ['salaried', 'self_employed', 'business_owner', 'retired'] as const;
export type EmploymentType = typeof EMPLOYMENT_TYPE_OPTIONS[number];

export const APPLICATION_STATUS_OPTIONS = ['pending', 'approved', 'rejected', 'disbursed'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];

export const RISK_TIER_OPTIONS = ['green', 'yellow', 'red'] as const;
export type RiskTier = typeof RISK_TIER_OPTIONS[number];

export const LOAN_PURPOSE_OPTIONS = ['home_loan', 'personal_loan', 'business_loan', 'education_loan', 'vehicle_loan'] as const;
export type LoanPurpose = typeof LOAN_PURPOSE_OPTIONS[number];

export const LOAN_STATUS_OPTIONS = ['active', 'closed', 'overdue', 'defaulted'] as const;
export type LoanStatus = typeof LOAN_STATUS_OPTIONS[number];

export const PAYMENT_STATUS_OPTIONS = ['success', 'failed', 'pending'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];

export const PAYMENT_TYPE_OPTIONS = ['emi', 'prepayment', 'penalty', 'foreclosure'] as const;
export type PaymentType = typeof PAYMENT_TYPE_OPTIONS[number];

export const PAYMENT_METHOD_OPTIONS = ['bank_transfer', 'cash', 'cheque', 'online', 'nach'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];