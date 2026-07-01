export const APPLICATION_STATUS_OPTIONS = ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'FUNDED'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];

export const LOAN_PURPOSE_OPTIONS = ['DEBT_CONSOLIDATION', 'HOME_IMPROVEMENT', 'MAJOR_PURCHASE', 'MEDICAL', 'EDUCATION', 'OTHER'] as const;
export type LoanPurpose = typeof LOAN_PURPOSE_OPTIONS[number];

export const LOAN_TERM_OPTIONS = [12, 24, 36, 48, 60] as const;
export type LoanTerm = typeof LOAN_TERM_OPTIONS[number];

export const EMPLOYMENT_STATUS_OPTIONS = ['EMPLOYED', 'SELF_EMPLOYED', 'UNEMPLOYED', 'RETIRED'] as const;
export type EmploymentStatus = typeof EMPLOYMENT_STATUS_OPTIONS[number];

export const DOCUMENT_TYPE_OPTIONS = ['PROOF_OF_INCOME', 'TAX_RETURNS', 'BANK_STATEMENTS', 'GOVERNMENT_ID', 'PROOF_OF_RESIDENCE', 'EMPLOYMENT_VERIFICATION'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const SCAN_STATUS_OPTIONS = ['PENDING', 'CLEAN', 'INFECTED'] as const;
export type ScanStatus = typeof SCAN_STATUS_OPTIONS[number];

export const AUDIT_ACTION_OPTIONS = ['CREATE', 'UPDATE', 'SUBMIT', 'APPROVE', 'REJECT', 'UPLOAD', 'DELETE', 'VIEW'] as const;
export type AuditAction = typeof AUDIT_ACTION_OPTIONS[number];

export interface ApplicationResponse {
  id: string;
  application_number: string;
  customer_id: string;
  customer_name: string;
  customer_email: string;
  status: ApplicationStatus;
  loan_amount: number;
  loan_purpose: LoanPurpose;
  loan_term_months: number;
  employer_name: string;
  job_title: string;
  employment_status: EmploymentStatus;
  years_employed: number;
  annual_income: number;
  monthly_expenses: number;
  existing_debt: number;
  dti_ratio: number;
  residential_address: string;
  residential_city: string;
  residential_state: string;
  residential_zip: string;
  rejection_reason: string | null;
  decision_notes: string | null;
  submitted_at: string | null;
  decided_at: string | null;
  documents_complete: boolean;
  created_at: string;
  updated_at: string;
}

export interface ApplicationCreate {
  customer_id: string;
  loan_amount: number;
  loan_purpose: LoanPurpose;
  loan_term_months: LoanTerm;
  employer_name?: string;
  job_title?: string;
  employment_status?: EmploymentStatus;
  years_employed?: number;
  annual_income?: number;
  monthly_expenses?: number;
  existing_debt?: number;
  residential_address?: string;
  residential_city?: string;
  residential_state?: string;
  residential_zip?: string;
}

export interface ApplicationUpdate {
  loan_amount?: number;
  loan_purpose?: LoanPurpose;
  loan_term_months?: LoanTerm;
  employer_name?: string;
  job_title?: string;
  employment_status?: EmploymentStatus;
  years_employed?: number;
  annual_income?: number;
  monthly_expenses?: number;
  existing_debt?: number;
  residential_address?: string;
  residential_city?: string;
  residential_state?: string;
  residential_zip?: string;
}

export interface ApplicationDecision {
  notes?: string;
}

export interface ApplicationRejection {
  rejection_reason: string;
  notes?: string;
}

export interface ApplicationListParams {
  status?: ApplicationStatus;
  customer_id?: string;
  search?: string;
  sort_by?: 'created_at' | 'submitted_at' | 'loan_amount' | 'application_number';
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

export interface CustomerResponse {
  id: string;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  ssn_last_four: string;
  email_verified: boolean;
  application_count: number;
  created_at: string;
  updated_at: string;
}

export interface CustomerCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  ssn_last_four: string;
}

export interface CustomerUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
}

export interface CustomerListParams {
  search?: string;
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

export interface DocumentResponse {
  id: string;
  application_id: string;
  document_type: DocumentType;
  file_name: string;
  file_size: number;
  mime_type: string;
  scan_status: ScanStatus;
  uploaded_at: string;
}

export interface DocumentListParams {
  application_id: string;
  document_type?: DocumentType;
}

export interface DocumentListResponse {
  items: DocumentResponse[];
  total: number;
}

export interface DashboardStats {
  total_applications: number;
  pending_review: number;
  approved_this_month: number;
  rejected_this_month: number;
  total_loan_amount_approved: number;
  average_loan_amount: number;
  average_processing_days: number;
}

export interface AuditLogResponse {
  id: string;
  application_id: string | null;
  application_number: string | null;
  action: AuditAction;
  entity_type: string;
  entity_id: string;
  user_id: string | null;
  user_email: string | null;
  details: string | null;
  ip_address: string | null;
  created_at: string;
}

export interface AuditLogListParams {
  application_id?: string;
  action?: AuditAction;
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}

export interface AuditLogListResponse {
  items: AuditLogResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}