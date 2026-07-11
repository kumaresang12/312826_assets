export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface ApplicationRequest {
  borrower_name: string;
  email: string;
  phone: string;
  annual_income: number;
  employment_status: 'employed' | 'self_employed' | 'unemployed' | 'retired';
  employment_years?: number;
  loan_amount: number;
  loan_purpose: 'debt_consolidation' | 'home_improvement' | 'medical' | 'business' | 'education' | 'other';
  loan_term_months?: number;
  requested_rate?: number;
}

export interface ApplicationResponse {
  id: string;
  application_number: string;
  borrower_name: string;
  email: string;
  phone: string;
  annual_income: number;
  employment_status: 'employed' | 'self_employed' | 'unemployed' | 'retired';
  employment_years?: number;
  loan_amount: number;
  loan_purpose: 'debt_consolidation' | 'home_improvement' | 'medical' | 'business' | 'education' | 'other';
  loan_term_months?: number;
  requested_rate?: number;
  status: 'draft' | 'submitted' | 'under_review' | 'approved' | 'declined' | 'funded';
  risk_score: number | null;
  risk_recommendation: 'auto_approve' | 'manual_review' | 'auto_decline' | null;
  approved_amount: number | null;
  approved_rate: number | null;
  officer_id: string | null;
  officer_name: string | null;
  review_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationListParams {
  status?: 'draft' | 'submitted' | 'under_review' | 'approved' | 'declined' | 'funded';
  officer_id?: string;
  risk_score_min?: number;
  risk_score_max?: number;
  loan_amount_min?: number;
  loan_amount_max?: number;
  sort_by?: 'created_at' | 'updated_at' | 'loan_amount' | 'risk_score';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ApplicationListResponse {
  data: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ReviewRequest {
  decision: 'approve' | 'decline';
  approved_amount?: number;
  approved_rate?: number;
  approved_term_months?: number;
  review_notes?: string;
}

export interface DocumentRequest {
  document_type: 'drivers_license' | 'passport' | 'national_id' | 'income_statement' | 'bank_statement' | 'other';
  file_name: string;
  file_url: string;
  file_size?: number;
  content_type?: string;
}

export interface DocumentResponse {
  id: string;
  application_id: string;
  document_type: 'drivers_license' | 'passport' | 'national_id' | 'income_statement' | 'bank_statement' | 'other';
  file_name: string;
  file_url: string;
  file_size?: number;
  content_type?: string;
  status: 'pending' | 'verified' | 'rejected';
  verification_notes: string | null;
  created_at: string;
}

export interface LoanResponse {
  id: string;
  loan_number: string;
  application_id: string;
  borrower_name: string;
  borrower_email?: string;
  principal_amount: number;
  interest_rate: number;
  term_months: number;
  monthly_payment: number;
  outstanding_balance: number;
  next_due_date: string | null;
  days_overdue: number;
  status: 'active' | 'paid_off' | 'defaulted' | 'charged_off';
  funded_date: string;
  maturity_date: string;
  created_at: string;
}

export interface LoanListParams {
  status?: 'active' | 'paid_off' | 'defaulted' | 'charged_off';
  borrower_name?: string;
  overdue?: boolean;
  sort_by?: 'created_at' | 'next_due_date' | 'outstanding_balance';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface LoanListResponse {
  data: LoanResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface PaymentRequest {
  amount: number;
  payment_method: 'ach' | 'debit_card' | 'credit_card' | 'bank_transfer';
  payment_source?: string;
  scheduled_date?: string;
  notes?: string;
}

export interface PaymentResponse {
  id: string;
  loan_id: string;
  amount: number;
  payment_method: 'ach' | 'debit_card' | 'credit_card' | 'bank_transfer';
  payment_source: string | null;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  payment_date: string;
  processed_date: string | null;
  transaction_id: string | null;
  failure_reason: string | null;
  principal_applied: number;
  interest_applied: number;
  fees_applied: number;
  notes: string | null;
  created_at: string;
}

export interface AnalyticsResponse {
  total_applications: number;
  total_approved: number;
  total_declined: number;
  approval_rate: number;
  average_loan_amount: number;
  total_portfolio_value: number;
  active_loans_count: number;
  overdue_loans_count: number;
  overdue_loans_value: number;
  payments_this_month: number;
  recent_activity: Array<{
    type: 'application' | 'approval' | 'payment' | 'funding';
    description: string;
    timestamp: string;
    amount: number | null;
  }>;
}

export const APPLICATION_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'declined', 'funded'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];

export const EMPLOYMENT_STATUS_OPTIONS = ['employed', 'self_employed', 'unemployed', 'retired'] as const;
export type EmploymentStatus = typeof EMPLOYMENT_STATUS_OPTIONS[number];

export const LOAN_PURPOSE_OPTIONS = ['debt_consolidation', 'home_improvement', 'medical', 'business', 'education', 'other'] as const;
export type LoanPurpose = typeof LOAN_PURPOSE_OPTIONS[number];

export const LOAN_TERM_OPTIONS = [12, 24, 36, 48, 60] as const;
export type LoanTerm = typeof LOAN_TERM_OPTIONS[number];

export const DECISION_OPTIONS = ['approve', 'decline'] as const;
export type Decision = typeof DECISION_OPTIONS[number];

export const DOCUMENT_TYPE_OPTIONS = ['drivers_license', 'passport', 'national_id', 'income_statement', 'bank_statement', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const LOAN_STATUS_OPTIONS = ['active', 'paid_off', 'defaulted', 'charged_off'] as const;
export type LoanStatus = typeof LOAN_STATUS_OPTIONS[number];

export const PAYMENT_METHOD_OPTIONS = ['ach', 'debit_card', 'credit_card', 'bank_transfer'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];

export const PAYMENT_STATUS_OPTIONS = ['pending', 'completed', 'failed', 'refunded'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];

export const SORT_BY_APPLICATION_OPTIONS = ['created_at', 'updated_at', 'loan_amount', 'risk_score'] as const;
export type SortByApplication = typeof SORT_BY_APPLICATION_OPTIONS[number];

export const SORT_BY_LOAN_OPTIONS = ['created_at', 'next_due_date', 'outstanding_balance'] as const;
export type SortByLoan = typeof SORT_BY_LOAN_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export const PERIOD_OPTIONS = ['7d', '30d', '90d', '1y'] as const;
export type Period = typeof PERIOD_OPTIONS[number];