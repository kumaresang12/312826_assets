export const KYC_STATUS_OPTIONS = ['pending', 'verified', 'rejected'] as const;
export type KycStatus = typeof KYC_STATUS_OPTIONS[number];
export const EMPLOYMENT_TYPE_OPTIONS = ['salaried', 'self_employed', 'business_owner', 'retired', 'student'] as const;
export type EmploymentType = typeof EMPLOYMENT_TYPE_OPTIONS[number];
export const LOAN_TYPE_OPTIONS = ['personal', 'home', 'auto', 'sme'] as const;
export type LoanType = typeof LOAN_TYPE_OPTIONS[number];
export const APPLICATION_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'disbursed'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const LOAN_STATUS_OPTIONS = ['active', 'closed', 'defaulted', 'written_off'] as const;
export type LoanStatus = typeof LOAN_STATUS_OPTIONS[number];
export const REPAYMENT_STATUS_OPTIONS = ['scheduled', 'paid', 'overdue', 'partially_paid'] as const;
export type RepaymentStatus = typeof REPAYMENT_STATUS_OPTIONS[number];
export const DISBURSEMENT_MODE_OPTIONS = ['neft', 'rtgs', 'imps'] as const;
export type DisbursementMode = typeof DISBURSEMENT_MODE_OPTIONS[number];
export interface CustomerResponse {
  id: string;
  customer_number: string;
  full_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  pan_number: string;
  address: string;
  employment_type: EmploymentType;
  annual_income: number;
  kyc_status: KycStatus;
  created_at: string;
  updated_at: string;
}
export interface CustomerCreate {
  full_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  pan_number: string;
  address: string;
  employment_type?: EmploymentType;
  annual_income?: number;
}
export interface CustomerUpdate {
  full_name?: string;
  email?: string;
  phone?: string;
  address?: string;
  employment_type?: EmploymentType;
  annual_income?: number;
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
  total_pages: number;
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
  collateral_details: string | null;
  status: ApplicationStatus;
  credit_score: number | null;
  rejection_reason: string | null;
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
}
export interface LoanApplicationUpdate {
  requested_amount?: number;
  tenure_months?: number;
  purpose?: string;
  collateral_details?: string | null;
}
export interface LoanApplicationListParams {
  search?: string;
  customer_id?: string;
  loan_type?: LoanType;
  status?: ApplicationStatus;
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
export interface LoanApprovalRequest {
  approved_amount: number;
  interest_rate: number;
  remarks?: string;
}
export interface LoanRejectionRequest {
  rejection_reason: string;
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
  disbursement_date: string | null;
  disbursement_mode: DisbursementMode | null;
  status: LoanStatus;
  next_emi_date: string | null;
  created_at: string;
  updated_at: string;
}
export interface LoanListParams {
  search?: string;
  customer_id?: string;
  loan_type?: LoanType;
  status?: LoanStatus;
  sort_by?: 'created_at' | 'principal_amount' | 'loan_number';
  order?: 'asc' | 'desc';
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
export interface DisbursementRequest {
  disbursement_mode: DisbursementMode;
  bank_account_number: string;
  ifsc_code: string;
}
export interface RepaymentResponse {
  id: string;
  loan_id: string;
  loan_number: string;
  installment_number: number;
  due_date: string;
  emi_amount: number;
  principal_component: number;
  interest_component: number;
  amount_paid: number;
  payment_date: string | null;
  status: RepaymentStatus;
  late_fee: number;
  created_at: string;
  updated_at: string;
}
export interface RepaymentListParams {
  loan_id?: string;
  status?: RepaymentStatus;
  due_date_from?: string;
  due_date_to?: string;
  sort_by?: 'due_date' | 'emi_amount';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface RepaymentListResponse {
  items: RepaymentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface PaymentRecordRequest {
  amount_paid: number;
  payment_date: string;
  payment_reference: string;
}
export interface DashboardStats {
  total_customers: number;
  total_applications: number;
  pending_applications: number;
  active_loans: number;
  total_disbursed_amount: number;
  total_outstanding_amount: number;
  overdue_repayments: number;
  applications_by_type: {
    personal: number;
    home: number;
    auto: number;
    sme: number;
  };
}