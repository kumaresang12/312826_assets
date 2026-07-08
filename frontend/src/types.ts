export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface CustomerResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  created_at: string;
  updated_at: string;
}

export interface CreateCustomerInput {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  phone: string;
}

export interface UpdateCustomerInput {
  first_name?: string;
  last_name?: string;
  phone?: string;
}

export const LOAN_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'denied', 'withdrawn'] as const;
export type LoanStatus = typeof LOAN_STATUS_OPTIONS[number];

export const TERM_MONTHS_OPTIONS = [24, 36, 48, 60] as const;
export type TermMonths = typeof TERM_MONTHS_OPTIONS[number];

export const EMPLOYMENT_STATUS_OPTIONS = ['employed', 'self_employed', 'unemployed', 'retired'] as const;
export type EmploymentStatus = typeof EMPLOYMENT_STATUS_OPTIONS[number];

export interface PersonalInfo {
  ssn?: string;
  date_of_birth?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
}

export interface FinancialInfo {
  annual_income?: number;
  employment_status?: EmploymentStatus;
  employer_name?: string;
  employment_length_years?: number;
}

export interface LoanApplicationResponse {
  id: string;
  customer_id: string;
  reference_number: string;
  amount: number;
  term_months: number;
  purpose?: string;
  status: LoanStatus;
  personal_info?: PersonalInfo;
  financial_info?: FinancialInfo;
  terms_accepted?: boolean;
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateLoanApplicationInput {
  customer_id: string;
  amount: number;
  term_months: TermMonths;
  purpose?: string;
  personal_info?: PersonalInfo;
  financial_info?: FinancialInfo;
}

export interface UpdateLoanApplicationInput {
  amount?: number;
  term_months?: TermMonths;
  purpose?: string;
  personal_info?: PersonalInfo;
  financial_info?: FinancialInfo;
}

export interface LoanApplicationListParams {
  customer_id: string;
  status?: LoanStatus;
  page?: number;
  page_size?: number;
}

export interface LoanApplicationListResponse {
  items: LoanApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface SubmitLoanApplicationInput {
  terms_accepted: boolean;
}

export interface PaymentCalculationResponse {
  monthly_payment: number;
  apr: number;
  total_payment: number;
  total_interest: number;
}

export const DOCUMENT_TYPE_OPTIONS = ['government_id', 'pay_stub', 'tax_return', 'bank_statement'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const DOCUMENT_STATUS_OPTIONS = ['uploading', 'uploaded', 'processing', 'verified', 'rejected'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];

export interface DocumentResponse {
  id: string;
  loan_application_id: string;
  document_type: DocumentType;
  filename: string;
  file_size?: number;
  status: DocumentStatus;
  download_url: string | null;
  created_at: string;
}

export interface CreateDocumentInput {
  loan_application_id: string;
  document_type: DocumentType;
  filename: string;
}

export interface DocumentListParams {
  loan_application_id: string;
  document_type?: DocumentType;
}

export interface DocumentUploadResponse {
  document_id: string;
  upload_url: string;
}

export const SUPPORT_CATEGORY_OPTIONS = ['application_help', 'technical_issue', 'account_question', 'other'] as const;
export type SupportCategory = typeof SUPPORT_CATEGORY_OPTIONS[number];

export const SUPPORT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type SupportStatus = typeof SUPPORT_STATUS_OPTIONS[number];

export interface SupportTicketResponse {
  id: string;
  customer_id: string;
  ticket_number: string;
  subject: string;
  description: string;
  category: SupportCategory;
  status: SupportStatus;
  created_at: string;
  updated_at: string;
}

export interface CreateSupportTicketInput {
  customer_id: string;
  subject: string;
  description: string;
  category: SupportCategory;
}

export interface SupportTicketListParams {
  customer_id: string;
  status?: SupportStatus;
}