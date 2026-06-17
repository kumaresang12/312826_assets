export const KYC_STATUS_OPTIONS = ['pending', 'verified', 'rejected'] as const;
export type KycStatus = typeof KYC_STATUS_OPTIONS[number];
export const EMPLOYMENT_TYPE_OPTIONS = ['salaried', 'self_employed', 'business_owner', 'retired', 'student'] as const;
export type EmploymentType = typeof EMPLOYMENT_TYPE_OPTIONS[number];
export const LOAN_TYPE_OPTIONS = ['personal', 'home', 'auto', 'sme'] as const;
export type LoanType = typeof LOAN_TYPE_OPTIONS[number];
export const LOAN_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'disbursed'] as const;
export type LoanStatus = typeof LOAN_STATUS_OPTIONS[number];
export const COLLATERAL_TYPE_OPTIONS = ['none', 'property', 'vehicle', 'fixed_deposit', 'gold'] as const;
export type CollateralType = typeof COLLATERAL_TYPE_OPTIONS[number];
export const EMI_STATUS_OPTIONS = ['pending', 'paid', 'overdue', 'partially_paid'] as const;
export type EmiStatus = typeof EMI_STATUS_OPTIONS[number];
export const PAYMENT_METHOD_OPTIONS = ['auto_debit', 'neft', 'rtgs', 'upi', 'cheque', 'cash'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];
export interface CustomerResponse {
  id: string;
  customer_number: string;
  full_name: string;
  email: string;
  phone: string;
  pan_number: string;
  aadhaar_number: string | null;
  date_of_birth: string;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  employment_type: EmploymentType | null;
  monthly_income: number | null;
  employer_name: string | null;
  kyc_status: KycStatus;
  credit_score: number | null;
  created_at: string;
  updated_at: string;
}
export interface CustomerCreateRequest {
  full_name: string;
  email: string;
  phone: string;
  pan_number: string;
  aadhaar_number?: string;
  date_of_birth: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  employment_type?: EmploymentType;
  monthly_income?: number;
  employer_name?: string;
}
export interface CustomerUpdateRequest {
  full_name?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  employment_type?: EmploymentType;
  monthly_income?: number;
  employer_name?: string;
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
  total_pages: number;
}
export interface LoanApplicationResponse {
  id: string;
  application_number: string;
  customer_id: string;
  customer_name: string;
  loan_type: LoanType;
  loan_amount: number;
  approved_amount: number | null;
  interest_rate: number | null;
  tenure_months: number;
  emi_amount: number | null;
  purpose: string;
  status: LoanStatus;
  collateral_type: CollateralType | null;
  collateral_value: number | null;
  collateral_description: string | null;
  rejection_reason: string | null;
  remarks: string | null;
  submitted_at: string | null;
  approved_at: string | null;
  disbursed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface LoanApplicationCreateRequest {
  customer_id: string;
  loan_type: LoanType;
  loan_amount: number;
  tenure_months: number;
  purpose: string;
  collateral_type?: CollateralType;
  collateral_value?: number;
  collateral_description?: string;
}
export interface LoanApplicationUpdateRequest {
  loan_amount?: number;
  tenure_months?: number;
  purpose?: string;
  collateral_type?: CollateralType;
  collateral_value?: number;
  collateral_description?: string;
}
export interface LoanApplicationListParams {
  search?: string;
  loan_type?: LoanType;
  status?: LoanStatus;
  customer_id?: string;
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
export interface ApproveRequest {
  approved_amount: number;
  interest_rate: number;
  tenure_months: number;
  remarks?: string;
}
export interface RejectRequest {
  rejection_reason: string;
}
export interface VerifyKycRequest {
  kyc_status: 'verified' | 'rejected';
  rejection_reason?: string;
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
  amount_paid: number | null;
  payment_date: string | null;
  payment_method: PaymentMethod | null;
  transaction_reference: string | null;
  status: EmiStatus;
  late_fee: number | null;
  outstanding_balance: number;
  created_at: string;
  updated_at: string;
}
export interface EMIPaymentCreateRequest {
  loan_application_id: string;
  emi_number: number;
  due_date: string;
  principal_amount: number;
  interest_amount: number;
  total_amount: number;
}
export interface EMIPaymentUpdateRequest {
  due_date?: string;
  principal_amount?: number;
  interest_amount?: number;
  total_amount?: number;
}
export interface EMIPaymentListParams {
  loan_application_id?: string;
  status?: EmiStatus;
  due_date_from?: string;
  due_date_to?: string;
  sort_by?: 'due_date' | 'emi_number' | 'amount';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface EMIPaymentListResponse {
  items: EMIPaymentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface RecordPaymentRequest {
  amount_paid: number;
  payment_date: string;
  payment_method: PaymentMethod;
  transaction_reference?: string;
}
export interface GenerateEmiScheduleRequest {
  first_emi_date: string;
}
export interface GenerateEmiScheduleResponse {
  loan_application_id: string;
  total_emis: number;
  emi_amount: number;
  schedules_created: number;
}
export interface ApplicationsByStatus {
  draft: number;
  submitted: number;
  under_review: number;
  approved: number;
  rejected: number;
  disbursed: number;
}
export interface ApplicationsByType {
  personal: number;
  home: number;
  auto: number;
  sme: number;
}
export interface DashboardStatsResponse {
  total_customers: number;
  verified_customers: number;
  pending_kyc: number;
  total_applications: number;
  applications_by_status: ApplicationsByStatus;
  applications_by_type: ApplicationsByType;
  total_disbursed_amount: number;
  total_pending_emis: number;
  total_overdue_emis: number;
  overdue_amount: number;
}