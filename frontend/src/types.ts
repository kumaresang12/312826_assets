export const KYC_STATUS_OPTIONS = ['pending', 'verified', 'rejected'] as const;
export type KycStatus = typeof KYC_STATUS_OPTIONS[number];
export const EMPLOYMENT_TYPE_OPTIONS = ['salaried', 'self_employed', 'business_owner', 'retired'] as const;
export type EmploymentType = typeof EMPLOYMENT_TYPE_OPTIONS[number];
export const LOAN_TYPE_OPTIONS = ['personal', 'home', 'auto', 'sme'] as const;
export type LoanType = typeof LOAN_TYPE_OPTIONS[number];
export const LOAN_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'disbursed'] as const;
export type LoanStatus = typeof LOAN_STATUS_OPTIONS[number];
export const RISK_RATING_OPTIONS = ['low', 'medium', 'high'] as const;
export type RiskRating = typeof RISK_RATING_OPTIONS[number];
export const REPAYMENT_STATUS_OPTIONS = ['scheduled', 'paid', 'overdue', 'partially_paid'] as const;
export type RepaymentStatus = typeof REPAYMENT_STATUS_OPTIONS[number];
export interface CustomerResponse {
  id: string;
  customer_number: string;
  full_name: string;
  email: string;
  phone: string;
  pan_number: string;
  date_of_birth: string;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  annual_income: number | null;
  employment_type: EmploymentType | null;
  kyc_status: KycStatus;
  created_at: string;
  updated_at: string;
}
export interface CustomerCreate {
  full_name: string;
  email: string;
  phone: string;
  pan_number: string;
  date_of_birth: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  annual_income?: number;
  employment_type?: EmploymentType;
}
export interface CustomerUpdate {
  full_name?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  annual_income?: number;
  employment_type?: EmploymentType;
  kyc_status?: KycStatus;
}
export interface CustomerListParams {
  search?: string;
  kyc_status?: KycStatus;
  sort_by?: 'created_at' | 'full_name';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface CustomerListResponse {
  items: CustomerResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface LoanApplicationResponse {
  id: string;
  application_number: string;
  customer_id: string;
  customer_name: string;
  loan_type: LoanType;
  requested_amount: number;
  approved_amount: number | null;
  interest_rate: number | null;
  tenure_months: number;
  emi_amount: number | null;
  purpose: string;
  collateral_details: string | null;
  status: LoanStatus;
  credit_score: number | null;
  risk_rating: RiskRating | null;
  rejection_reason: string | null;
  approved_by: string | null;
  approved_at: string | null;
  disbursed_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface LoanApplicationCreate {
  customer_id: string;
  loan_type: LoanType;
  requested_amount: number;
  tenure_months: number;
  purpose: string;
  collateral_details?: string | null;
  notes?: string | null;
}
export interface LoanApplicationUpdate {
  requested_amount?: number;
  tenure_months?: number;
  purpose?: string;
  collateral_details?: string | null;
  notes?: string | null;
}
export interface LoanApplicationListParams {
  search?: string;
  customer_id?: string;
  loan_type?: LoanType;
  status?: LoanStatus;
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
}
export interface LoanApprovalRequest {
  approved_amount: number;
  interest_rate: number;
  approved_by: string;
  notes?: string | null;
}
export interface LoanRejectionRequest {
  rejection_reason: string;
}
export interface RepaymentResponse {
  id: string;
  loan_application_id: string;
  application_number: string;
  customer_name: string;
  emi_number: number;
  emi_amount: number;
  principal_component: number;
  interest_component: number;
  due_date: string;
  paid_date: string | null;
  paid_amount: number | null;
  payment_reference: string | null;
  status: RepaymentStatus;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface RepaymentCreate {
  loan_application_id: string;
  emi_number: number;
  emi_amount: number;
  principal_component: number;
  interest_component: number;
  due_date: string;
}
export interface RepaymentUpdate {
  due_date?: string;
  status?: RepaymentStatus;
}
export interface RepaymentListParams {
  loan_application_id?: string;
  status?: RepaymentStatus;
  due_date_from?: string;
  due_date_to?: string;
  sort_by?: 'due_date' | 'emi_amount' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface RepaymentListResponse {
  items: RepaymentResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface RecordPaymentRequest {
  paid_amount: number;
  paid_date: string;
  payment_reference?: string | null;
}
export interface DashboardStats {
  total_customers: number;
  total_applications: number;
  pending_applications: number;
  approved_applications: number;
  rejected_applications: number;
  total_disbursed_amount: number;
  total_outstanding_amount: number;
  overdue_repayments: number;
  upcoming_repayments_this_week: number;
}