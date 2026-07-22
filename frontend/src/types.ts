export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  user: UserResponse;
}

export interface UserResponse {
  id: string;
  email: string;
  role: UserRole;
  first_name: string;
  last_name: string;
  created_at: string;
}

export const USER_ROLE_OPTIONS = ['CUSTOMER', 'LOAN_OFFICER', 'ADMIN'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];

export interface CustomerCreateRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  phone: string;
  date_of_birth: string;
  address?: string;
  annual_income?: number;
}

export interface CustomerUpdateRequest {
  first_name?: string;
  last_name?: string;
  phone?: string;
  address?: string;
  annual_income?: number;
  status?: CustomerStatus;
}

export interface CustomerResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  date_of_birth: string;
  address: string | null;
  annual_income: number | null;
  status: CustomerStatus;
  created_at: string;
  updated_at: string;
}

export const CUSTOMER_STATUS_OPTIONS = ['ACTIVE', 'SUSPENDED', 'CLOSED'] as const;
export type CustomerStatus = typeof CUSTOMER_STATUS_OPTIONS[number];

export interface CustomerListResponse {
  items: CustomerResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface CustomerListParams {
  search?: string;
  status?: CustomerStatus;
  page?: number;
  page_size?: number;
}

export interface DashboardStatsResponse {
  active_loans: number;
  pending_applications: number;
  total_outstanding: number;
  next_payment_due: string | null;
  overdue_payments?: number;
}

export interface LoanApplicationCreateRequest {
  customer_id: string;
  loan_type: LoanType;
  amount: number;
  purpose: string;
  tenure_months?: number;
  property_value?: number | null;
  property_address?: string | null;
  vehicle_make?: string | null;
  vehicle_model?: string | null;
  vehicle_year?: number | null;
  business_name?: string | null;
  business_type?: string | null;
}

export interface LoanApplicationResponse {
  id: string;
  customer_id: string;
  loan_type: LoanType;
  amount: number;
  purpose: string;
  tenure_months: number | null;
  status: ApplicationStatus;
  property_value: number | null;
  property_address: string | null;
  vehicle_make: string | null;
  vehicle_model: string | null;
  vehicle_year: number | null;
  business_name: string | null;
  business_type: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export const LOAN_TYPE_OPTIONS = ['PERSONAL', 'HOME', 'AUTO', 'SME'] as const;
export type LoanType = typeof LOAN_TYPE_OPTIONS[number];

export const APPLICATION_STATUS_OPTIONS = ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'DISBURSED'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];

export interface LoanApplicationListResponse {
  items: LoanApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface LoanApplicationListParams {
  customer_id?: string;
  loan_type?: LoanType;
  status?: ApplicationStatus;
  page?: number;
  page_size?: number;
}

export interface LoanResponse {
  id: string;
  customer_id: string;
  application_id: string;
  loan_type: LoanType;
  principal_amount: number;
  interest_rate: number;
  tenure_months: number;
  emi_amount: number;
  outstanding_balance: number;
  status: LoanStatus;
  disbursed_at: string;
  created_at: string;
}

export const LOAN_STATUS_OPTIONS = ['ACTIVE', 'CLOSED', 'DEFAULTED'] as const;
export type LoanStatus = typeof LOAN_STATUS_OPTIONS[number];

export interface LoanListResponse {
  items: LoanResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface LoanListParams {
  customer_id?: string;
  loan_type?: LoanType;
  status?: LoanStatus;
  page?: number;
  page_size?: number;
}

export interface EMIInstallment {
  installment_number: number;
  due_date: string;
  principal_amount: number;
  interest_amount: number;
  total_amount: number;
  status: EMIStatus;
}

export const EMI_STATUS_OPTIONS = ['PENDING', 'PAID', 'OVERDUE'] as const;
export type EMIStatus = typeof EMI_STATUS_OPTIONS[number];

export interface EMIScheduleResponse {
  loan_id: string;
  installments: EMIInstallment[];
}

export interface PaymentCreateRequest {
  loan_id: string;
  amount: number;
  payment_method: PaymentMethod;
  reference_number?: string;
  payment_date?: string;
}

export interface PaymentResponse {
  id: string;
  loan_id: string;
  amount: number;
  payment_method: PaymentMethod;
  reference_number: string | null;
  status: PaymentStatus;
  payment_date: string;
  created_at: string;
}

export const PAYMENT_METHOD_OPTIONS = ['BANK_TRANSFER', 'UPI', 'DEBIT_CARD', 'CREDIT_CARD', 'CASH'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];

export const PAYMENT_STATUS_OPTIONS = ['PENDING', 'COMPLETED', 'FAILED', 'OVERDUE'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];

export interface PaymentListResponse {
  items: PaymentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface PaymentListParams {
  customer_id?: string;
  loan_id?: string;
  status?: PaymentStatus[];
  page?: number;
  page_size?: number;
}

export interface DocumentResponse {
  id: string;
  application_id: string;
  document_type: DocumentType;
  filename: string;
  file_size: number;
  download_url?: string;
  uploaded_at: string;
}

export const DOCUMENT_TYPE_OPTIONS = ['IDENTITY', 'INCOME', 'PROPERTY', 'VEHICLE', 'BANK_STATEMENT'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];