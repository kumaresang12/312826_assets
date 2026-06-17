export const KYC_STATUS_OPTIONS = ['pending', 'verified', 'rejected'] as const;
export type KycStatus = typeof KYC_STATUS_OPTIONS[number];
export const EMPLOYMENT_TYPE_OPTIONS = ['salaried', 'self_employed', 'business', 'retired', 'student'] as const;
export type EmploymentType = typeof EMPLOYMENT_TYPE_OPTIONS[number];
export const LOAN_TYPE_OPTIONS = ['personal', 'home', 'auto', 'sme'] as const;
export type LoanType = typeof LOAN_TYPE_OPTIONS[number];
export const LOAN_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'disbursed', 'closed'] as const;
export type LoanStatus = typeof LOAN_STATUS_OPTIONS[number];
export const REPAYMENT_STATUS_OPTIONS = ['scheduled', 'paid', 'overdue', 'partially_paid'] as const;
export type RepaymentStatus = typeof REPAYMENT_STATUS_OPTIONS[number];
export const PAYMENT_METHOD_OPTIONS = ['neft', 'rtgs', 'imps', 'upi', 'cash', 'cheque'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];
export interface CustomerResponse {
  id: string;
  customer_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  pan_number: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  employment_type?: EmploymentType;
  monthly_income?: number;
  kyc_status: KycStatus;
  created_at: string;
  updated_at: string;
}
export interface CustomerCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  pan_number: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  employment_type?: EmploymentType;
  monthly_income?: number;
}
export interface CustomerUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  employment_type?: EmploymentType;
  monthly_income?: number;
  kyc_status?: KycStatus;
}
export interface CustomerListParams {
  search?: string;
  kyc_status?: KycStatus;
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
  requested_tenure_months: number;
  approved_amount: number | null;
  interest_rate: number | null;
  approved_tenure_months: number | null;
  emi_amount: number | null;
  purpose: string;
  collateral_details: string | null;
  employer_name: string | null;
  years_at_current_job: number | null;
  status: LoanStatus;
  rejection_reason: string | null;
  disbursement_date: string | null;
  created_at: string;
  updated_at: string;
}
export interface LoanApplicationCreate {
  customer_id: string;
  loan_type: LoanType;
  requested_amount: number;
  requested_tenure_months: number;
  purpose: string;
  collateral_details?: string;
  employer_name?: string;
  years_at_current_job?: number;
}
export interface LoanApplicationUpdate {
  requested_amount?: number;
  requested_tenure_months?: number;
  purpose?: string;
  collateral_details?: string;
  employer_name?: string;
  years_at_current_job?: number;
}
export interface LoanApplicationListParams {
  search?: string;
  loan_type?: LoanType;
  status?: LoanStatus;
  customer_id?: string;
  sort_by?: 'created_at' | 'amount' | 'status';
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
export interface ApproveApplicationRequest {
  approved_amount: number;
  interest_rate: number;
  tenure_months: number;
  remarks?: string;
}
export interface RejectApplicationRequest {
  rejection_reason: string;
}
export interface RepaymentResponse {
  id: string;
  application_id: string;
  application_number: string;
  customer_name: string;
  emi_number: number;
  due_date: string;
  principal_amount: number;
  interest_amount: number;
  total_amount: number;
  amount_paid: number;
  payment_date: string | null;
  payment_method: PaymentMethod | null;
  transaction_reference: string | null;
  status: RepaymentStatus;
  created_at: string;
  updated_at: string;
}
export interface RepaymentCreate {
  application_id: string;
  emi_number: number;
  due_date: string;
  principal_amount: number;
  interest_amount: number;
  total_amount: number;
}
export interface RepaymentUpdate {
  due_date?: string;
  principal_amount?: number;
  interest_amount?: number;
  total_amount?: number;
}
export interface RepaymentListParams {
  application_id?: string;
  status?: RepaymentStatus;
  due_date_from?: string;
  due_date_to?: string;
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
  amount_paid: number;
  payment_date: string;
  payment_method: PaymentMethod;
  transaction_reference?: string;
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
  applications_by_type: {
    personal: number;
    home: number;
    auto: number;
    sme: number;
  };
}