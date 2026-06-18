export const KYC_STATUS_OPTIONS = ['pending', 'verified', 'rejected'] as const;
export type KycStatus = typeof KYC_STATUS_OPTIONS[number];
export const EMPLOYMENT_TYPE_OPTIONS = ['salaried', 'self_employed', 'business', 'retired', 'student'] as const;
export type EmploymentType = typeof EMPLOYMENT_TYPE_OPTIONS[number];
export const LOAN_TYPE_OPTIONS = ['personal', 'home', 'auto', 'sme'] as const;
export type LoanType = typeof LOAN_TYPE_OPTIONS[number];
export const LOAN_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'disbursed', 'active', 'closed', 'npa'] as const;
export type LoanStatus = typeof LOAN_STATUS_OPTIONS[number];
export const RISK_RATING_OPTIONS = ['AAA', 'AA', 'A', 'BBB', 'BB', 'B', 'C'] as const;
export type RiskRating = typeof RISK_RATING_OPTIONS[number];
export const ECL_STAGE_OPTIONS = ['stage_1', 'stage_2', 'stage_3'] as const;
export type EclStage = typeof ECL_STAGE_OPTIONS[number];
export const PAYMENT_MODE_OPTIONS = ['neft', 'rtgs', 'imps', 'cheque', 'cash'] as const;
export type PaymentMode = typeof PAYMENT_MODE_OPTIONS[number];
export const PAYMENT_STATUS_OPTIONS = ['pending', 'completed', 'failed', 'reversed'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];
export interface CustomerResponse {
  id: string;
  customer_number: string;
  full_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  pan_number: string;
  aadhaar_number: string | null;
  address: string;
  city: string | null;
  state: string | null;
  pincode: string | null;
  employment_type: EmploymentType | null;
  annual_income: number | null;
  kyc_status: KycStatus;
  credit_score: number | null;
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
  address: string;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  employment_type?: EmploymentType | null;
  annual_income?: number | null;
}
export interface CustomerUpdate {
  full_name?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  employment_type?: EmploymentType;
  annual_income?: number;
  kyc_status?: KycStatus;
}
export interface CustomerListParams {
  search?: string;
  kyc_status?: KycStatus;
  sort_by?: 'created_at' | 'full_name' | 'kyc_status';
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
export interface LoanResponse {
  id: string;
  loan_number: string;
  customer_id: string;
  customer_name: string;
  loan_type: LoanType;
  loan_amount: number;
  approved_amount: number | null;
  tenure_months: number;
  interest_rate: number;
  approved_interest_rate: number | null;
  emi_amount: number | null;
  purpose: string;
  status: LoanStatus;
  risk_rating: RiskRating | null;
  risk_weight_percent: number | null;
  ecl_stage: EclStage | null;
  ecl_provision_percent: number | null;
  collateral_value: number | null;
  collateral_description: string | null;
  ltv_ratio: number | null;
  outstanding_balance: number | null;
  total_paid: number | null;
  next_due_date: string | null;
  days_past_due: number | null;
  disbursement_date: string | null;
  approval_notes: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}
export interface LoanCreate {
  customer_id: string;
  loan_type: LoanType;
  loan_amount: number;
  tenure_months: number;
  interest_rate: number;
  purpose: string;
  collateral_value?: number | null;
  collateral_description?: string | null;
}
export interface LoanUpdate {
  loan_amount?: number;
  tenure_months?: number;
  interest_rate?: number;
  purpose?: string;
  collateral_value?: number;
  collateral_description?: string;
}
export interface LoanApproval {
  approved_amount: number;
  approved_interest_rate: number;
  approval_notes?: string | null;
}
export interface LoanRejection {
  rejection_reason: string;
}
export interface LoanListParams {
  search?: string;
  customer_id?: string;
  loan_type?: LoanType;
  status?: LoanStatus;
  risk_rating?: RiskRating;
  sort_by?: 'created_at' | 'loan_amount' | 'status' | 'risk_rating';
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
export interface PaymentResponse {
  id: string;
  payment_number: string;
  loan_id: string;
  loan_number: string;
  customer_name: string;
  amount: number;
  principal_component: number | null;
  interest_component: number | null;
  payment_mode: PaymentMode;
  payment_date: string;
  status: PaymentStatus;
  reference_number: string | null;
  remarks: string | null;
  created_at: string;
  updated_at: string;
}
export interface PaymentCreate {
  loan_id: string;
  amount: number;
  payment_mode: PaymentMode;
  payment_date: string;
  reference_number?: string | null;
  remarks?: string | null;
}
export interface PaymentListParams {
  loan_id?: string;
  status?: PaymentStatus;
  payment_mode?: PaymentMode;
  sort_by?: 'created_at' | 'amount' | 'payment_date';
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
export interface DashboardSummary {
  total_customers: number;
  total_loans: number;
  total_disbursed_amount: number;
  total_outstanding_balance: number;
  loans_by_status: Record<string, number>;
  loans_by_type: Record<string, number>;
  npa_count: number;
  npa_amount: number;
  pending_approvals: number;
  recent_payments_count: number;
  recent_payments_amount: number;
}