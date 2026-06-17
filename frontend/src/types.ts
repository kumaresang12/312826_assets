export const CUSTOMER_STATUS_OPTIONS = ['active', 'inactive', 'suspended'] as const;
export type CustomerStatus = typeof CUSTOMER_STATUS_OPTIONS[number];
export const EMPLOYMENT_STATUS_OPTIONS = ['employed', 'self_employed', 'unemployed', 'retired'] as const;
export type EmploymentStatus = typeof EMPLOYMENT_STATUS_OPTIONS[number];
export const LOAN_TYPE_OPTIONS = ['personal', 'home', 'auto'] as const;
export type LoanType = typeof LOAN_TYPE_OPTIONS[number];
export const LOAN_APPLICATION_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'disbursed'] as const;
export type LoanApplicationStatus = typeof LOAN_APPLICATION_STATUS_OPTIONS[number];
export const RISK_RATING_OPTIONS = ['low', 'medium', 'high'] as const;
export type RiskRating = typeof RISK_RATING_OPTIONS[number];
export const PAYMENT_TYPE_OPTIONS = ['emi', 'prepayment', 'late_fee', 'penalty'] as const;
export type PaymentType = typeof PAYMENT_TYPE_OPTIONS[number];
export const PAYMENT_STATUS_OPTIONS = ['scheduled', 'pending', 'completed', 'failed', 'cancelled'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];
export interface CustomerResponse {
  id: string;
  customer_number: string;
  full_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  ssn_last_four: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state: string;
  zip_code: string;
  annual_income: number;
  employment_status: EmploymentStatus;
  employer_name: string | null;
  status: CustomerStatus;
  credit_score: number | null;
  created_at: string;
  updated_at: string;
}
export interface CustomerCreate {
  full_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  ssn_last_four: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  annual_income: number;
  employment_status: EmploymentStatus;
  employer_name?: string;
}
export interface CustomerUpdate {
  full_name?: string;
  email?: string;
  phone?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  annual_income?: number;
  employment_status?: EmploymentStatus;
  employer_name?: string;
  status?: CustomerStatus;
}
export interface CustomerListParams {
  search?: string;
  status?: CustomerStatus | '';
  sort_by?: 'created_at' | 'full_name' | 'email';
  order?: 'asc' | 'desc';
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
export interface LoanApplicationResponse {
  id: string;
  application_number: string;
  customer_id: string;
  customer_name: string;
  loan_type: LoanType;
  requested_amount: number;
  requested_term_months: number;
  approved_amount: number | null;
  interest_rate: number | null;
  term_months: number | null;
  monthly_payment: number | null;
  purpose: string;
  collateral_description: string | null;
  collateral_value: number | null;
  status: LoanApplicationStatus;
  credit_score_at_application: number | null;
  dti_ratio: number | null;
  risk_rating: RiskRating | null;
  rejection_reason: string | null;
  submitted_at: string | null;
  decided_at: string | null;
  disbursed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface LoanApplicationCreate {
  customer_id: string;
  loan_type: LoanType;
  requested_amount: number;
  requested_term_months: number;
  purpose: string;
  collateral_description?: string;
  collateral_value?: number;
}
export interface LoanApplicationUpdate {
  requested_amount?: number;
  requested_term_months?: number;
  purpose?: string;
  collateral_description?: string;
  collateral_value?: number;
}
export interface LoanApplicationListParams {
  search?: string;
  customer_id?: string;
  loan_type?: LoanType | '';
  status?: LoanApplicationStatus | '';
  sort_by?: 'created_at' | 'requested_amount' | 'application_number';
  order?: 'asc' | 'desc';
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
export interface ApprovalRequest {
  approved_amount: number;
  interest_rate: number;
  term_months: number;
  notes?: string;
}
export interface RejectionRequest {
  rejection_reason: string;
}
export interface PaymentResponse {
  id: string;
  payment_number: string;
  loan_application_id: string;
  application_number: string;
  customer_id: string;
  customer_name: string;
  amount: number;
  principal_amount: number;
  interest_amount: number;
  due_date: string;
  paid_date: string | null;
  payment_type: PaymentType;
  status: PaymentStatus;
  retry_count: number;
  failure_reason: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface PaymentCreate {
  loan_application_id: string;
  amount: number;
  principal_amount?: number;
  interest_amount?: number;
  due_date: string;
  payment_type: PaymentType;
}
export interface PaymentUpdate {
  amount?: number;
  due_date?: string;
  status?: PaymentStatus;
}
export interface PaymentListParams {
  loan_application_id?: string;
  customer_id?: string;
  status?: PaymentStatus | '';
  due_date_from?: string;
  due_date_to?: string;
  sort_by?: 'due_date' | 'amount' | 'created_at';
  order?: 'asc' | 'desc';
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
export interface DashboardStats {
  total_customers: number;
  total_applications: number;
  pending_applications: number;
  approved_applications: number;
  rejected_applications: number;
  total_disbursed_amount: number;
  total_outstanding_amount: number;
  payments_due_this_month: number;
  overdue_payments: number;
  collection_rate: number;
}