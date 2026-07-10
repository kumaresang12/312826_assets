export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface ApplicationRequest {
  customer_id: string;
  product_type: 'personal' | 'home' | 'auto' | 'sme';
  loan_amount: number;
  loan_purpose?: string;
  employment_income?: number;
  credit_score?: number;
}

export interface ApplicationResponse {
  id: string;
  application_number: string;
  customer_id: string;
  customer_name: string;
  product_type: 'personal' | 'home' | 'auto' | 'sme';
  loan_amount: number;
  loan_purpose: string;
  employment_income: number;
  credit_score: number;
  status: 'draft' | 'submitted' | 'under_review' | 'approved' | 'rejected';
  risk_score: number;
  created_at: string;
  updated_at: string;
}

export interface ApplicationListParams {
  status?: 'draft' | 'submitted' | 'under_review' | 'approved' | 'rejected';
  product_type?: 'personal' | 'home' | 'auto' | 'sme';
  customer_name?: string;
  page?: number;
  page_size?: number;
}

export interface ApplicationListResponse {
  applications: ApplicationResponse[];
  total_count: number;
  page: number;
  page_size: number;
}

export interface CustomerRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  ssn?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
}

export interface CustomerResponse {
  id: string;
  customer_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  ssn_masked: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  zip_code: string;
  kyc_status: 'pending' | 'verified' | 'rejected';
  created_at: string;
  updated_at: string;
}

export interface CustomerListParams {
  search?: string;
  kyc_status?: 'pending' | 'verified' | 'rejected';
  page?: number;
  page_size?: number;
}

export interface CustomerListResponse {
  customers: CustomerResponse[];
  total_count: number;
  page: number;
  page_size: number;
}

export interface DocumentRequest {
  application_id: string;
  document_type: 'identity' | 'income' | 'bank_statement' | 'collateral' | 'other';
  file_name: string;
  file_url: string;
  file_size?: number;
}

export interface DocumentResponse {
  id: string;
  application_id: string;
  document_type: 'identity' | 'income' | 'bank_statement' | 'collateral' | 'other';
  file_name: string;
  file_url: string;
  file_size: number;
  status: 'uploaded' | 'processing' | 'verified' | 'rejected';
  verification_notes: string;
  created_at: string;
  updated_at: string;
}

export interface DocumentListParams {
  application_id?: string;
  document_type?: 'identity' | 'income' | 'bank_statement' | 'collateral' | 'other';
  status?: 'uploaded' | 'processing' | 'verified' | 'rejected';
  page?: number;
  page_size?: number;
}

export interface DocumentListResponse {
  documents: DocumentResponse[];
  total_count: number;
  page: number;
  page_size: number;
}

export interface AuditLogResponse {
  id: string;
  entity_type: 'application' | 'customer' | 'document';
  entity_id: string;
  action: 'create' | 'update' | 'delete' | 'approve' | 'reject' | 'verify';
  user_id: string;
  user_name: string;
  changes: Record<string, unknown>;
  ip_address: string;
  user_agent: string;
  created_at: string;
}

export interface AuditLogListParams {
  entity_type?: 'application' | 'customer' | 'document';
  entity_id?: string;
  action?: 'create' | 'update' | 'delete' | 'approve' | 'reject' | 'verify';
  user_id?: string;
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}

export interface AuditLogListResponse {
  audit_logs: AuditLogResponse[];
  total_count: number;
  page: number;
  page_size: number;
}

export interface HealthResponse {
  status: string;
}

export const APPLICATION_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'rejected'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];

export const PRODUCT_TYPE_OPTIONS = ['personal', 'home', 'auto', 'sme'] as const;
export type ProductType = typeof PRODUCT_TYPE_OPTIONS[number];

export const KYC_STATUS_OPTIONS = ['pending', 'verified', 'rejected'] as const;
export type KycStatus = typeof KYC_STATUS_OPTIONS[number];

export const DOCUMENT_TYPE_OPTIONS = ['identity', 'income', 'bank_statement', 'collateral', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const DOCUMENT_STATUS_OPTIONS = ['uploaded', 'processing', 'verified', 'rejected'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];

export const ENTITY_TYPE_OPTIONS = ['application', 'customer', 'document'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];

export const ACTION_OPTIONS = ['create', 'update', 'delete', 'approve', 'reject', 'verify'] as const;
export type ActionType = typeof ACTION_OPTIONS[number];