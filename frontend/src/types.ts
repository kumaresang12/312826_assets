export const KYC_STATUS_OPTIONS = ['pending', 'verified', 'rejected'] as const;
export type KycStatus = typeof KYC_STATUS_OPTIONS[number];
export const EMPLOYMENT_TYPE_OPTIONS = ['salaried', 'self_employed', 'business_owner', 'retired', 'student'] as const;
export type EmploymentType = typeof EMPLOYMENT_TYPE_OPTIONS[number];
export const LOAN_TYPE_OPTIONS = ['personal', 'home', 'auto', 'sme'] as const;
export type LoanType = typeof LOAN_TYPE_OPTIONS[number];
export const LOAN_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'disbursed'] as const;
export type LoanStatus = typeof LOAN_STATUS_OPTIONS[number];
export const RISK_CATEGORY_OPTIONS = ['low', 'medium', 'high'] as const;
export type RiskCategory = typeof RISK_CATEGORY_OPTIONS[number];
export const EMI_STATUS_OPTIONS = ['scheduled', 'paid', 'overdue', 'partially_paid'] as const;
export type EmiStatus = typeof EMI_STATUS_OPTIONS[number];
export const PAYMENT_METHOD_OPTIONS = ['nach', 'upi', 'neft', 'rtgs', 'cash'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];
export interface CustomerResponse {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  pan_number: string;
  aadhaar_number: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  employment_type: EmploymentType | null;
  monthly_income: number | null;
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
  aadhaar_number?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  employment_type?: EmploymentType | null;
  monthly_income?: number | null;
}
export interface CustomerUpdate {
  full_name?: string;
  email?: string;
  phone?: string;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  employment_type?: EmploymentType | null;
  monthly_income?: number | null;
  kyc_status?: KycStatus;
}
export interface CustomerListParams {
  search?: string;
  kyc_status?: KycStatus;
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
}
export interface LoanApplicationResponse {
  id: string;
  application_number: string;
  customer_id: string;
  customer_name: string;
  loan_type: LoanType;
  amount_requested: number;
  amount_approved: number | null;
  interest_rate: number | null;
  tenure_months: number;
  purpose: string;
  status: LoanStatus;
  risk_score: number | null;
  risk_category: RiskCategory | null;
  collateral_value: number | null;
  vehicle_age_years: number | null;
  business_age_years: number | null;
  rejection_reason: string | null;
  approved_by: string | null;
  approved_at: string | null;
  disbursed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface LoanApplicationCreate {
  customer_id: string;
  loan_type: LoanType;
  amount_requested: number;
  tenure_months: number;
  purpose: string;
  collateral_value?: number | null;
  vehicle_age_years?: number | null;
  business_age_years?: number | null;
}
export interface LoanApplicationUpdate {
  amount_requested?: number;
  tenure_months?: number;
  purpose?: string;
  collateral_value?: number | null;
  vehicle_age_years?: number | null;
  business_age_years?: number | null;
}
export interface LoanApplicationListParams {
  search?: string;
  customer_id?: string;
  loan_type?: LoanType;
  status?: LoanStatus;
  sort_by?: 'created_at' | 'amount_requested' | 'application_number';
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
  amount_approved: number;
  interest_rate: number;
  approved_by: string;
}
export interface LoanRejectionRequest {
  rejection_reason: string;
}
export interface EMIPaymentResponse {
  id: string;
  loan_application_id: string;
  application_number: string;
  customer_name: string;
  emi_number: number;
  due_date: string;
  principal_amount: number;
  interest_amount: number;
  total_amount: number;
  amount_paid: number;
  status: EmiStatus;
  payment_date: string | null;
  payment_method: PaymentMethod | null;
  transaction_reference: string | null;
  created_at: string;
  updated_at: string;
}
export interface EMIPaymentCreate {
  loan_application_id: string;
  emi_number: number;
  due_date: string;
  principal_amount: number;
  interest_amount: number;
}
export interface EMIPaymentUpdate {
  due_date?: string;
  status?: EmiStatus;
}
export interface EMIPaymentListParams {
  loan_application_id?: string;
  customer_id?: string;
  status?: EmiStatus;
  due_date_from?: string;
  due_date_to?: string;
  sort_by?: 'due_date' | 'amount' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface EMIPaymentListResponse {
  items: EMIPaymentResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface RecordPaymentRequest {
  amount_paid: number;
  payment_date: string;
  payment_method: PaymentMethod;
  transaction_reference?: string | null;
}
export interface DashboardSummary {
  total_customers: number;
  total_applications: number;
  pending_applications: number;
  approved_applications: number;
  rejected_applications: number;
  total_disbursed_amount: number;
  upcoming_emis_count: number;
  overdue_emis_count: number;
  overdue_amount: number;
}