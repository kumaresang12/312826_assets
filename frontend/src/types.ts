export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: UserResponse;
}

export interface UserRegistrationRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  phone: string;
  date_of_birth?: string;
}

export interface UserUpdateRequest {
  first_name?: string;
  last_name?: string;
  phone?: string;
  date_of_birth?: string;
  address?: string;
}

export const ROLE_OPTIONS = ['applicant', 'loan_officer', 'underwriter', 'compliance', 'operations', 'admin'] as const;
export type Role = typeof ROLE_OPTIONS[number];

export const USER_STATUS_OPTIONS = ['active', 'inactive', 'suspended'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];

export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  date_of_birth: string | null;
  address: string | null;
  role: Role;
  status: UserStatus;
  created_at: string;
  updated_at: string;
}

export const LOAN_TYPE_OPTIONS = ['personal', 'home', 'auto', 'sme'] as const;
export type LoanType = typeof LOAN_TYPE_OPTIONS[number];

export const EMPLOYMENT_TYPE_OPTIONS = ['salaried', 'self_employed', 'business', 'retired', 'unemployed'] as const;
export type EmploymentType = typeof EMPLOYMENT_TYPE_OPTIONS[number];

export const APPLICATION_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'disbursed'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];

export interface ApplicationCreateRequest {
  loan_type: LoanType;
  amount: number;
  purpose: string;
  tenure_months?: number;
  monthly_income?: number;
  employment_type?: EmploymentType;
  company_name?: string;
}

export interface ApplicationUpdateRequest {
  amount?: number;
  purpose?: string;
  tenure_months?: number;
  monthly_income?: number;
  employment_type?: EmploymentType;
  company_name?: string;
}

export interface ApplicationResponse {
  id: string;
  application_number: string;
  user_id: string;
  loan_type: LoanType;
  amount: number;
  purpose: string;
  tenure_months: number | null;
  monthly_income: number | null;
  employment_type: EmploymentType | null;
  company_name: string | null;
  status: ApplicationStatus;
  submitted_at: string | null;
  reviewed_at: string | null;
  reviewed_by: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationListParams {
  status?: ApplicationStatus;
  loan_type?: LoanType;
  search?: string;
  sort_by?: 'created_at' | 'updated_at' | 'amount' | 'application_number';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ApplicationListResponse {
  items: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export const DOCUMENT_TYPE_OPTIONS = ['identity_proof', 'address_proof', 'income_proof', 'bank_statement', 'property_document', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const DOCUMENT_STATUS_OPTIONS = ['uploaded', 'processing', 'verified', 'rejected'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];

export interface DocumentResponse {
  id: string;
  application_id: string;
  document_type: DocumentType;
  filename: string;
  original_filename: string;
  file_size: number;
  mime_type: string;
  description: string | null;
  status: DocumentStatus;
  verification_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentListParams {
  application_id?: string;
  document_type?: DocumentType;
  status?: DocumentStatus;
}

export interface DocumentListResponse {
  items: DocumentResponse[];
}