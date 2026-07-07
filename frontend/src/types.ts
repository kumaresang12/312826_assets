export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface LoanApplicationRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  pan_number: string;
  aadhaar_number: string;
  date_of_birth?: string;
  monthly_income: number;
  employment_type: 'SALARIED' | 'SELF_EMPLOYED' | 'BUSINESS';
  company_name?: string;
  work_experience_years?: number;
  loan_amount: number;
  tenure_months: number;
  purpose?: 'PERSONAL' | 'MEDICAL' | 'EDUCATION' | 'TRAVEL' | 'HOME_IMPROVEMENT' | 'DEBT_CONSOLIDATION';
}

export interface LoanApplicationResponse {
  id: string;
  application_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  pan_number?: string;
  aadhaar_number?: string;
  date_of_birth?: string;
  monthly_income?: number;
  employment_type?: 'SALARIED' | 'SELF_EMPLOYED' | 'BUSINESS';
  company_name?: string;
  work_experience_years?: number;
  loan_amount: number;
  tenure_months: number;
  purpose?: 'PERSONAL' | 'MEDICAL' | 'EDUCATION' | 'TRAVEL' | 'HOME_IMPROVEMENT' | 'DEBT_CONSOLIDATION';
  status: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'DISBURSED' | 'ACTIVE' | 'CLOSED';
  credit_score: number | null;
  approval_amount: number | null;
  interest_rate: number | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface LoanApplicationListParams {
  status?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface LoanApplicationListResponse {
  items: LoanApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface LoanResponse {
  id: string;
  loan_number: string;
  application_id: string;
  customer_name: string;
  principal_amount: number;
  interest_rate: number;
  tenure_months: number;
  monthly_emi: number;
  outstanding_balance: number;
  status: 'ACTIVE' | 'PAID_OFF' | 'DEFAULTED';
  disbursement_date: string;
  next_due_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface LoanListParams {
  status?: string;
  customer_name?: string;
  page?: number;
  page_size?: number;
}

export interface LoanListResponse {
  items: LoanResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface PaymentRequest {
  amount: number;
  payment_method: 'BANK_TRANSFER' | 'UPI' | 'DEBIT_CARD' | 'NET_BANKING';
  transaction_reference: string;
  payment_date?: string;
}

export interface PaymentResponse {
  id: string;
  loan_id: string;
  amount: number;
  payment_method: 'BANK_TRANSFER' | 'UPI' | 'DEBIT_CARD' | 'NET_BANKING' | 'AUTO_DEBIT';
  payment_date: string;
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
  transaction_reference: string;
  principal_component?: number;
  interest_component?: number;
  created_at: string;
  updated_at: string;
}

export interface DocumentResponse {
  id: string;
  application_id: string;
  document_type: 'PAN_CARD' | 'AADHAAR' | 'SALARY_SLIP' | 'BANK_STATEMENT' | 'ID_PROOF';
  file_name: string;
  file_size: number;
  upload_date: string;
  status: 'UPLOADED' | 'VERIFIED' | 'REJECTED';
  created_at: string;
}

export const APPLICATION_STATUS_OPTIONS = ['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'DISBURSED', 'ACTIVE', 'CLOSED'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];

export const LOAN_STATUS_OPTIONS = ['ACTIVE', 'PAID_OFF', 'DEFAULTED'] as const;
export type LoanStatus = typeof LOAN_STATUS_OPTIONS[number];

export const EMPLOYMENT_TYPE_OPTIONS = ['SALARIED', 'SELF_EMPLOYED', 'BUSINESS'] as const;
export type EmploymentType = typeof EMPLOYMENT_TYPE_OPTIONS[number];

export const PURPOSE_OPTIONS = ['PERSONAL', 'MEDICAL', 'EDUCATION', 'TRAVEL', 'HOME_IMPROVEMENT', 'DEBT_CONSOLIDATION'] as const;
export type Purpose = typeof PURPOSE_OPTIONS[number];

export const PAYMENT_METHOD_OPTIONS = ['BANK_TRANSFER', 'UPI', 'DEBIT_CARD', 'NET_BANKING'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];

export const DOCUMENT_TYPE_OPTIONS = ['PAN_CARD', 'AADHAAR', 'SALARY_SLIP', 'BANK_STATEMENT', 'ID_PROOF'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const PAYMENT_STATUS_OPTIONS = ['PENDING', 'COMPLETED', 'FAILED'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];