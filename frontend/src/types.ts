export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface PaginationResponse {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export const CUSTOMER_STATUS_OPTIONS = ['active', 'inactive', 'pending'] as const;
export type CustomerStatus = typeof CUSTOMER_STATUS_OPTIONS[number];

export const KYC_STATUS_OPTIONS = ['pending', 'verified', 'rejected'] as const;
export type KycStatus = typeof KYC_STATUS_OPTIONS[number];

export const EMPLOYMENT_TYPE_OPTIONS = ['salaried', 'self_employed', 'business_owner', 'retired'] as const;
export type EmploymentType = typeof EMPLOYMENT_TYPE_OPTIONS[number];

export const LOAN_TYPE_OPTIONS = ['personal', 'home', 'auto', 'sme'] as const;
export type LoanType = typeof LOAN_TYPE_OPTIONS[number];

export const APPLICATION_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'disbursed'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];

export const LOAN_STATUS_OPTIONS = ['active', 'closed', 'default', 'restructured'] as const;
export type LoanStatus = typeof LOAN_STATUS_OPTIONS[number];

export const PAYMENT_METHOD_OPTIONS = ['auto_debit', 'manual_transfer', 'cash', 'cheque', 'online'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];

export const PAYMENT_STATUS_OPTIONS = ['pending', 'completed', 'failed', 'cancelled'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];

export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];

export const CUSTOMER_SORT_OPTIONS = ['name', 'created_at', 'credit_score'] as const;
export type CustomerSort = typeof CUSTOMER_SORT_OPTIONS[number];

export const APPLICATION_SORT_OPTIONS = ['created_at', 'amount', 'application_number'] as const;
export type ApplicationSort = typeof APPLICATION_SORT_OPTIONS[number];

export const LOAN_SORT_OPTIONS = ['created_at', 'principal_amount', 'loan_number', 'next_due_date'] as const;
export type LoanSort = typeof LOAN_SORT_OPTIONS[number];

export interface CustomerRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  pan_number: string;
  aadhar_number?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  annual_income?: number;
  employment_type?: EmploymentType;
  employer_name?: string;
}

export interface CustomerResponse {
  id: string;
  customer_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  pan_number: string;
  aadhar_number?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  annual_income?: number;
  employment_type?: EmploymentType;
  employer_name?: string;
  status: CustomerStatus;
  kyc_status: KycStatus;
  credit_score?: number;
  created_at: string;
  updated_at: string;
}

export interface LoanApplicationRequest {
  customer_id: string;
  loan_type: LoanType;
  requested_amount: number;
  tenure_months: number;
  purpose: string;
  monthly_income?: number;
  existing_loans?: number;
  collateral_value?: number;
  guarantor_name?: string;
  guarantor_phone?: string;
}

export interface LoanApplicationResponse {
  id: string;
  application_number: string;
  customer_id: string;
  customer_name: string;
  loan_type: LoanType;
  requested_amount: number;
  approved_amount?: number;
  tenure_months: number;
  interest_rate?: number;
  purpose: string;
  monthly_income?: number;
  existing_loans?: number;
  collateral_value?: number;
  guarantor_name?: string;
  guarantor_phone?: string;
  status: ApplicationStatus;
  risk_score?: number;
  credit_bureau_score?: number;
  approval_comments?: string;
  created_at: string;
  updated_at: string;
}

export interface LoanResponse {
  id: string;
  loan_number: string;
  application_id: string;
  customer_id: string;
  customer_name: string;
  loan_type: LoanType;
  principal_amount: number;
  outstanding_amount: number;
  interest_rate: number;
  tenure_months: number;
  emi_amount: number;
  disbursement_date: string;
  maturity_date: string;
  next_due_date: string;
  status: LoanStatus;
  overdue_days: number;
  penalty_amount: number;
  created_at: string;
  updated_at: string;
}

export interface PaymentRequest {
  amount: number;
  payment_method: PaymentMethod;
  payment_date: string;
  transaction_reference?: string;
  notes?: string;
}

export interface PaymentResponse {
  id: string;
  payment_number: string;
  loan_id: string;
  amount: number;
  principal_component: number;
  interest_component: number;
  penalty_component: number;
  payment_method: PaymentMethod;
  payment_date: string;
  transaction_reference?: string;
  status: PaymentStatus;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface CustomerListParams {
  search?: string;
  status?: CustomerStatus;
  kyc_status?: KycStatus;
  sort_by?: CustomerSort;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface ApplicationListParams {
  search?: string;
  status?: ApplicationStatus;
  loan_type?: LoanType[];
  customer_id?: string;
  sort_by?: ApplicationSort;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface LoanListParams {
  search?: string;
  status?: LoanStatus;
  loan_type?: LoanType[];
  customer_id?: string;
  sort_by?: LoanSort;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface PaymentListParams {
  page?: number;
  page_size?: number;
}

export interface CustomerListResponse {
  data: CustomerResponse[];
  pagination: PaginationResponse;
}

export interface ApplicationListResponse {
  data: LoanApplicationResponse[];
  pagination: PaginationResponse;
}

export interface LoanListResponse {
  data: LoanResponse[];
  pagination: PaginationResponse;
}

export interface PaymentListResponse {
  data: PaymentResponse[];
  pagination: PaginationResponse;
}

export interface DashboardStats {
  total_customers: number;
  active_loans: number;
  pending_applications: number;
  total_disbursed: number;
  monthly_collections: number;
  overdue_amount: number;
}

export interface ApprovalRequest {
  approved_amount: number;
  interest_rate: number;
  tenure_months: number;
  comments?: string;
}