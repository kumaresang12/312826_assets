export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface PaginationResponse {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface BorrowerRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  ssn: string;
  date_of_birth: string;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  annual_income?: number;
  employment_status?: EmploymentStatus;
  employer_name?: string;
  job_title?: string;
  years_employed?: number;
}

export interface BorrowerResponse extends BorrowerRequest {
  id: string;
  status: BorrowerStatus;
  created_at: string;
  updated_at: string;
}

export interface ApplicationRequest {
  borrower_id: string;
  loan_type: LoanType;
  amount: number;
  term_months: number;
  purpose: string;
  vehicle_year?: number | null;
  vehicle_make?: string | null;
  vehicle_model?: string | null;
  vehicle_vin?: string | null;
  property_address?: string | null;
  property_value?: number | null;
  business_name?: string | null;
  business_type?: string | null;
}

export interface ApplicationResponse extends ApplicationRequest {
  id: string;
  application_number: string;
  status: ApplicationStatus;
  assigned_officer_id?: string | null;
  approval_tier?: number | null;
  interest_rate?: number | null;
  monthly_payment?: number | null;
  created_at: string;
  updated_at: string;
  submitted_at?: string | null;
}

export interface DocumentResponse {
  id: string;
  application_id: string;
  document_type: DocumentType;
  filename: string;
  file_size: number;
  mime_type: string;
  description?: string;
  verification_status: VerificationStatus;
  verification_notes?: string | null;
  verified_by?: string | null;
  verified_at?: string | null;
  s3_key: string;
  download_url: string;
  created_at: string;
  updated_at: string;
}

export interface LoanOfficerRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  tier_level: number;
  max_loan_amount?: number;
  specializations?: LoanType[];
  license_number?: string;
}

export interface LoanOfficerResponse extends LoanOfficerRequest {
  id: string;
  employee_id: string;
  status: OfficerStatus;
  active_cases: number;
  total_approved: number;
  created_at: string;
  updated_at: string;
}

export interface BorrowersListParams {
  search?: string;
  status?: BorrowerStatus;
  page?: number;
  page_size?: number;
}

export interface BorrowersListResponse {
  data: BorrowerResponse[];
  pagination: PaginationResponse;
}

export interface ApplicationsListParams {
  borrower_id?: string;
  loan_type?: LoanType;
  status?: ApplicationStatus;
  officer_id?: string;
  sort_by?: 'created_at' | 'amount' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ApplicationsListResponse {
  data: ApplicationResponse[];
  pagination: PaginationResponse;
}

export interface DocumentsListParams {
  application_id?: string;
  document_type?: DocumentType;
  verification_status?: VerificationStatus;
  page?: number;
  page_size?: number;
}

export interface DocumentsListResponse {
  data: DocumentResponse[];
  pagination: PaginationResponse;
}

export interface LoanOfficersListParams {
  status?: OfficerStatus;
  tier_level?: number;
  page?: number;
  page_size?: number;
}

export interface LoanOfficersListResponse {
  data: LoanOfficerResponse[];
  pagination: PaginationResponse;
}

export const BORROWER_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type BorrowerStatus = typeof BORROWER_STATUS_OPTIONS[number];

export const EMPLOYMENT_STATUS_OPTIONS = ['employed', 'self_employed', 'unemployed', 'retired', 'student'] as const;
export type EmploymentStatus = typeof EMPLOYMENT_STATUS_OPTIONS[number];

export const LOAN_TYPE_OPTIONS = ['personal', 'auto', 'heloc', 'student', 'business'] as const;
export type LoanType = typeof LOAN_TYPE_OPTIONS[number];

export const APPLICATION_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'funded'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];

export const DOCUMENT_TYPE_OPTIONS = ['income_verification', 'bank_statement', 'tax_return', 'employment_letter', 'identity', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const VERIFICATION_STATUS_OPTIONS = ['pending', 'verified', 'rejected'] as const;
export type VerificationStatus = typeof VERIFICATION_STATUS_OPTIONS[number];

export const OFFICER_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type OfficerStatus = typeof OFFICER_STATUS_OPTIONS[number];

export const TIER_LEVEL_OPTIONS = [1, 2, 3, 4] as const;
export type TierLevel = typeof TIER_LEVEL_OPTIONS[number];

export const SORT_BY_OPTIONS = ['created_at', 'amount', 'status'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export interface CreateBorrowerInput extends BorrowerRequest {}
export interface UpdateBorrowerInput extends BorrowerRequest {}

export interface CreateApplicationInput extends ApplicationRequest {}
export interface UpdateApplicationInput extends ApplicationRequest {}

export interface CreateLoanOfficerInput extends LoanOfficerRequest {}
export interface UpdateLoanOfficerInput extends LoanOfficerRequest {}

export interface StatusUpdateInput {
  status: ApplicationStatus;
  notes?: string;
}

export interface VerificationUpdateInput {
  verification_status: 'verified' | 'rejected';
  notes?: string;
}

export interface UploadDocumentInput {
  file: File;
  application_id: string;
  document_type: DocumentType;
  description?: string;
}