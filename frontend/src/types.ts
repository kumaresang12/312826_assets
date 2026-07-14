export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export const APPLICATION_STATUS_OPTIONS = ['pending', 'under_review', 'approved', 'rejected', 'disbursed'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];

export const APPLICATION_PURPOSE_OPTIONS = ['personal', 'medical', 'education', 'home_improvement', 'debt_consolidation', 'wedding', 'travel', 'other'] as const;
export type ApplicationPurpose = typeof APPLICATION_PURPOSE_OPTIONS[number];

export const EMPLOYMENT_TYPE_OPTIONS = ['salaried', 'self_employed', 'business_owner', 'professional'] as const;
export type EmploymentType = typeof EMPLOYMENT_TYPE_OPTIONS[number];

export const REJECTION_REASON_OPTIONS = ['insufficient_income', 'poor_credit_score', 'incomplete_documents', 'employment_verification_failed', 'other'] as const;
export type RejectionReason = typeof REJECTION_REASON_OPTIONS[number];

export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];

export const MARITAL_STATUS_OPTIONS = ['single', 'married', 'divorced', 'widowed'] as const;
export type MaritalStatus = typeof MARITAL_STATUS_OPTIONS[number];

export const KYC_STATUS_OPTIONS = ['pending', 'in_progress', 'verified', 'rejected'] as const;
export type KycStatus = typeof KYC_STATUS_OPTIONS[number];

export const DISBURSEMENT_STATUS_OPTIONS = ['pending', 'processing', 'completed', 'failed'] as const;
export type DisbursementStatus = typeof DISBURSEMENT_STATUS_OPTIONS[number];

export const PAYMENT_STATUS_OPTIONS = ['pending', 'paid', 'overdue', 'partial'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];

export const PAYMENT_METHOD_OPTIONS = ['bank_transfer', 'cheque', 'cash', 'online', 'upi'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];

export interface ApplicationRequest {
  customer_id: string;
  loan_amount: number;
  purpose: ApplicationPurpose;
  tenure_months: number;
  monthly_income: number;
  employment_type: EmploymentType;
  employer_name?: string;
  work_experience_years?: number;
  existing_emi?: number;
}

export interface ApplicationUpdateRequest {
  loan_amount?: number;
  purpose?: ApplicationPurpose;
  tenure_months?: number;
  monthly_income?: number;
  employment_type?: EmploymentType;
  employer_name?: string;
  work_experience_years?: number;
  existing_emi?: number;
}

export interface ApplicationResponse {
  id: string;
  application_number: string;
  customer_id: string;
  customer_name: string;
  loan_amount: number;
  approved_amount: number | null;
  purpose: string;
  tenure_months: number;
  interest_rate: number | null;
  monthly_income: number;
  employment_type: string;
  employer_name: string | null;
  work_experience_years: number | null;
  existing_emi: number;
  status: ApplicationStatus;
  risk_score: number | null;
  credit_score: number | null;
  assigned_officer_id: string | null;
  assigned_officer_name: string | null;
  rejection_reason: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CustomerRequest {
  full_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  gender?: Gender;
  pan_number: string;
  aadhaar_number?: string;
  marital_status?: MaritalStatus;
  current_address?: string;
  permanent_address?: string;
  city?: string;
  state?: string;
  pincode?: string;
}

export interface CustomerUpdateRequest {
  full_name?: string;
  email?: string;
  phone?: string;
  gender?: Gender;
  marital_status?: MaritalStatus;
  current_address?: string;
  permanent_address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  kyc_status?: KycStatus;
}

export interface CustomerResponse {
  id: string;
  customer_number: string;
  full_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  age: number;
  gender: string;
  pan_number: string;
  aadhaar_number: string;
  marital_status: string;
  current_address: string;
  permanent_address: string;
  city: string;
  state: string;
  pincode: string;
  kyc_status: KycStatus;
  total_applications: number;
  active_loans: number;
  created_at: string;
  updated_at: string;
}

export interface DisbursementRequest {
  application_id: string;
  amount: number;
  account_number: string;
  ifsc_code: string;
  account_holder_name: string;
  bank_name?: string;
}

export interface DisbursementResponse {
  id: string;
  disbursement_number: string;
  application_id: string;
  application_number: string;
  customer_name: string;
  amount: number;
  account_number: string;
  ifsc_code: string;
  account_holder_name: string;
  bank_name: string;
  status: DisbursementStatus;
  transaction_id: string | null;
  failure_reason: string | null;
  notes: string | null;
  processed_by: string | null;
  processed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaymentRequest {
  application_id: string;
  emi_number?: number;
  amount_paid: number;
  payment_date: string;
  payment_method: PaymentMethod;
  transaction_reference?: string;
  notes?: string;
}

export interface PaymentResponse {
  id: string;
  payment_number: string;
  application_id: string;
  application_number: string;
  customer_name: string;
  emi_number: number;
  due_amount: number;
  amount_paid: number;
  due_date: string;
  payment_date: string;
  payment_method: string;
  transaction_reference: string | null;
  status: PaymentStatus;
  days_overdue: number | null;
  notes: string | null;
  recorded_by: string;
  created_at: string;
  updated_at: string;
}

export interface DashboardStats {
  total_applications: number;
  pending_applications: number;
  approved_applications: number;
  rejected_applications: number;
  total_disbursed: number;
  pending_disbursements: number;
  overdue_payments: number;
  collections_this_month: number;
}

export interface ApplicationListParams {
  status?: string[];
  customer_id?: string;
  officer_id?: string;
  page?: number;
  page_size?: number;
}

export interface ApplicationListResponse {
  applications: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CustomerListParams {
  search?: string;
  kyc_status?: string[];
  page?: number;
  page_size?: number;
}

export interface CustomerListResponse {
  customers: CustomerResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DisbursementListParams {
  status?: string[];
  application_id?: string;
  page?: number;
  page_size?: number;
}

export interface DisbursementListResponse {
  disbursements: DisbursementResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface PaymentListParams {
  application_id?: string;
  status?: string[];
  due_from?: string;
  due_to?: string;
  page?: number;
  page_size?: number;
}

export interface PaymentListResponse {
  payments: PaymentResponse[];
  total: number;
  page: number;
  page_size: number;
}