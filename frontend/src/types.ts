export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface ApplicationRequest {
  loan_type: 'personal' | 'auto';
  loan_amount: number;
  loan_term: number;
  purpose?: string;
  applicant: ApplicantData;
  vehicle?: VehicleData | null;
}

export interface ApplicationResponse {
  id: string;
  application_number: string;
  status: 'draft' | 'submitted' | 'under_review' | 'approved' | 'declined' | 'funded';
  loan_type: 'personal' | 'auto';
  loan_amount: number;
  loan_term: number;
  purpose?: string;
  interest_rate: number | null;
  monthly_payment: number | null;
  applicant: ApplicantData;
  vehicle: VehicleData | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicantData {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  ssn: string;
  date_of_birth: string;
  annual_income: number;
  employment_status: 'employed' | 'self_employed' | 'unemployed' | 'retired';
  employer_name?: string;
  job_title?: string;
  address?: AddressData;
}

export interface AddressData {
  street: string;
  city: string;
  state: string;
  zip_code: string;
}

export interface VehicleData {
  vin: string;
  year: number;
  make: string;
  model: string;
  trim?: string;
  mileage?: number;
  estimated_value?: number;
}

export interface CreditPullRequest {
  applicant_id: string;
  inquiry_type: 'soft' | 'hard';
  permissible_purpose?: 'credit_application' | 'pre_qualification';
}

export interface CreditReportResponse {
  id: string;
  applicant_id: string;
  credit_score: number;
  equifax_score: number;
  experian_score: number;
  transunion_score: number;
  debt_to_income: number;
  total_debt: number;
  payment_history: 'excellent' | 'good' | 'fair' | 'poor';
  recent_delinquencies: number;
  created_at: string;
}

export interface DecisionRequest {
  application_id: string;
}

export interface DecisionResponse {
  id: string;
  application_id: string;
  decision: 'approved' | 'declined' | 'manual_review';
  interest_rate: number | null;
  approved_amount: number | null;
  reason_codes: string[];
  decision_factors: Record<string, unknown>;
  created_at: string;
}

export interface DocumentResponse {
  id: string;
  application_id: string;
  document_type: 'income_verification' | 'identity' | 'bank_statements' | 'vehicle_title' | 'insurance';
  file_name: string;
  file_size: number;
  mime_type: string;
  status: 'uploaded' | 'processing' | 'verified' | 'rejected';
  upload_url: string;
  created_at: string;
}

export interface PaymentRequest {
  application_id: string;
  amount: number;
  payment_method: 'ach' | 'credit_card';
  payment_source: Record<string, unknown>;
}

export interface PaymentResponse {
  id: string;
  application_id: string;
  amount: number;
  payment_method: 'ach' | 'credit_card';
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  payment_date: string;
  transaction_id: string;
  created_at: string;
}

export interface AutopayRequest {
  application_id: string;
  payment_method: 'ach' | 'credit_card';
  payment_day: number;
  payment_source: Record<string, unknown>;
}

export interface AutopayResponse {
  id: string;
  application_id: string;
  payment_method: 'ach' | 'credit_card';
  payment_day: number;
  status: 'active' | 'paused' | 'cancelled';
  next_payment_date: string;
  created_at: string;
}

export interface ApplicationListParams {
  status?: string[];
  loan_type?: string;
  search?: string;
  sort_by?: 'created_at' | 'amount' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ApplicationListResponse {
  applications: ApplicationResponse[];
  total_count: number;
  page: number;
  page_size: number;
}

export interface PaymentListParams {
  application_id?: string;
  status?: string;
  page?: number;
  page_size?: number;
}

export interface PaymentListResponse {
  payments: PaymentResponse[];
  total_count: number;
  page: number;
  page_size: number;
}

export const APPLICATION_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'declined', 'funded'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];

export const LOAN_TYPE_OPTIONS = ['personal', 'auto'] as const;
export type LoanType = typeof LOAN_TYPE_OPTIONS[number];

export const EMPLOYMENT_STATUS_OPTIONS = ['employed', 'self_employed', 'unemployed', 'retired'] as const;
export type EmploymentStatus = typeof EMPLOYMENT_STATUS_OPTIONS[number];

export const DOCUMENT_TYPE_OPTIONS = ['income_verification', 'identity', 'bank_statements', 'vehicle_title', 'insurance'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const PAYMENT_METHOD_OPTIONS = ['ach', 'credit_card'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];

export const PAYMENT_STATUS_OPTIONS = ['pending', 'completed', 'failed', 'refunded'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];

export const INQUIRY_TYPE_OPTIONS = ['soft', 'hard'] as const;
export type InquiryType = typeof INQUIRY_TYPE_OPTIONS[number];

export const PAYMENT_HISTORY_OPTIONS = ['excellent', 'good', 'fair', 'poor'] as const;
export type PaymentHistoryType = typeof PAYMENT_HISTORY_OPTIONS[number];