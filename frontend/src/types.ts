export const BORROWER_STATUS_OPTIONS = ['active', 'inactive', 'blacklisted'] as const;
export type BorrowerStatus = typeof BORROWER_STATUS_OPTIONS[number];
export const EMPLOYMENT_STATUS_OPTIONS = ['employed', 'self_employed', 'unemployed', 'retired'] as const;
export type EmploymentStatus = typeof EMPLOYMENT_STATUS_OPTIONS[number];
export const LOAN_TYPE_OPTIONS = ['personal', 'home', 'auto'] as const;
export type LoanType = typeof LOAN_TYPE_OPTIONS[number];
export const LOAN_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'disbursed', 'closed'] as const;
export type LoanStatus = typeof LOAN_STATUS_OPTIONS[number];
export const PAYMENT_STATUS_OPTIONS = ['scheduled', 'processing', 'completed', 'failed', 'retry_pending'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];
export const PAYMENT_TYPE_OPTIONS = ['emi', 'prepayment', 'penalty', 'disbursement'] as const;
export type PaymentType = typeof PAYMENT_TYPE_OPTIONS[number];
export const RISK_RATING_OPTIONS = ['low', 'medium', 'high'] as const;
export type RiskRating = typeof RISK_RATING_OPTIONS[number];
export interface BorrowerResponse {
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
  annual_income: number;
  employment_status: EmploymentStatus;
  employer_name: string | null;
  credit_score: number | null;
  credit_score_date: string | null;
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
  address_line1?: string;
  address_line2?: string | null;
  city?: string;
  state?: string;
  zip_code?: string;
  annual_income: number;
  employment_status: EmploymentStatus;
  employer_name?: string | null;
  status?: BorrowerStatus;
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
  annual_income?: number;
  employment_status?: EmploymentStatus;
  employer_name?: string | null;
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
  items: BorrowerResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface LoanApplicationResponse {
  id: string;
  application_number: string;
  borrower_id: string;
  borrower_name: string;
  loan_type: LoanType;
  requested_amount: number;
  requested_term_months: number;
  purpose: string;
  collateral_description: string | null;
  collateral_value: number | null;
  status: LoanStatus;
  credit_score_at_application: number | null;
  debt_to_income_ratio: number | null;
  risk_rating: RiskRating | null;
  approved_amount: number | null;
  approved_rate: number | null;
  approved_term_months: number | null;
  monthly_payment: number | null;
  rejection_reason: string | null;
  submitted_at: string | null;
  decision_at: string | null;
  disbursed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface LoanApplicationCreate {
  borrower_id: string;
  loan_type: LoanType;
  requested_amount: number;
  requested_term_months: number;
  purpose: string;
  collateral_description?: string | null;
  collateral_value?: number | null;
}
export interface LoanApplicationUpdate {
  requested_amount?: number;
  requested_term_months?: number;
  purpose?: string;
  collateral_description?: string | null;
  collateral_value?: number | null;
}
export interface LoanApplicationListParams {
  search?: string;
  borrower_id?: string;
  loan_type?: LoanType;
  status?: LoanStatus;
  min_amount?: number;
  max_amount?: number;
  sort_by?: 'created_at' | 'loan_amount' | 'application_number';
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
export interface ApproveApplicationInput {
  approved_amount: number;
  approved_rate: number;
  approved_term_months: number;
  notes?: string;
}
export interface RejectApplicationInput {
  rejection_reason: string;
}
export interface PaymentResponse {
  id: string;
  payment_number: string;
  loan_application_id: string;
  application_number: string;
  borrower_name: string;
  payment_type: PaymentType;
  amount: number;
  principal_amount: number;
  interest_amount: number;
  due_date: string;
  status: PaymentStatus;
  retry_count: number;
  processed_at: string | null;
  failure_reason: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface PaymentCreate {
  loan_application_id: string;
  payment_type: PaymentType;
  amount: number;
  principal_amount?: number;
  interest_amount?: number;
  due_date: string;
}
export interface PaymentUpdate {
  amount?: number;
  principal_amount?: number;
  interest_amount?: number;
  due_date?: string;
  status?: PaymentStatus;
}
export interface PaymentListParams {
  loan_application_id?: string;
  status?: PaymentStatus;
  payment_type?: PaymentType;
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
  total_borrowers: number;
  active_loans: number;
  pending_applications: number;
  total_disbursed: number;
  total_collected: number;
  overdue_payments: number;
  approval_rate: number;
  average_loan_amount: number;
  loans_by_type: {
    personal: number;
    home: number;
    auto: number;
  };
  applications_by_status: {
    draft: number;
    submitted: number;
    under_review: number;
    approved: number;
    rejected: number;
    disbursed: number;
    closed: number;
  };
}
export interface RecentApplicationsResponse {
  items: LoanApplicationResponse[];
}
export interface UpcomingPaymentsResponse {
  items: PaymentResponse[];
}