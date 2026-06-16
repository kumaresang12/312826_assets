export const KYC_STATUS_OPTIONS = ['PENDING', 'IN_PROGRESS', 'VERIFIED', 'REJECTED'] as const;
export type KycStatus = typeof KYC_STATUS_OPTIONS[number];
export const RISK_CATEGORY_OPTIONS = ['LOW', 'MEDIUM', 'HIGH'] as const;
export type RiskCategory = typeof RISK_CATEGORY_OPTIONS[number];
export const EMPLOYMENT_TYPE_OPTIONS = ['SALARIED', 'SELF_EMPLOYED', 'BUSINESS', 'RETIRED', 'STUDENT'] as const;
export type EmploymentType = typeof EMPLOYMENT_TYPE_OPTIONS[number];
export const LOAN_TYPE_OPTIONS = ['PERSONAL', 'HOME', 'AUTO', 'SME'] as const;
export type LoanType = typeof LOAN_TYPE_OPTIONS[number];
export const LOAN_STATUS_OPTIONS = ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'RISK_ASSESSMENT', 'APPROVED', 'REJECTED', 'DISBURSED', 'ACTIVE', 'CLOSED', 'DEFAULT'] as const;
export type LoanStatus = typeof LOAN_STATUS_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['SALARY_SLIP', 'BANK_STATEMENT', 'ITR', 'PROPERTY_DEED', 'INSURANCE', 'IDENTITY', 'ADDRESS', 'EMPLOYMENT_LETTER'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const VERIFICATION_STATUS_OPTIONS = ['PENDING', 'VERIFIED', 'REJECTED'] as const;
export type VerificationStatus = typeof VERIFICATION_STATUS_OPTIONS[number];
export interface CustomerResponse {
  id: string;
  customer_number: string;
  full_name: string;
  email: string;
  phone_number: string;
  date_of_birth: string;
  pan_number?: string;
  aadhar_number?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  employment_type?: EmploymentType;
  annual_income?: number;
  kyc_status?: KycStatus;
  risk_category?: RiskCategory;
  is_active?: boolean;
  created_at: string;
  updated_at: string;
}
export interface CustomerListResponse {
  items: CustomerResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface CustomerCreateRequest {
  full_name: string;
  email: string;
  phone_number: string;
  date_of_birth: string;
  pan_number?: string;
  aadhar_number?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  employment_type?: EmploymentType;
  annual_income?: number;
}
export interface CustomerUpdateRequest {
  full_name?: string;
  email?: string;
  phone_number?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  employment_type?: EmploymentType;
  annual_income?: number;
  risk_category?: RiskCategory;
}
export interface KYCInitiateRequest {
  pan_number: string;
  aadhar_number: string;
}
export interface KYCUpdateRequest {
  kyc_status: KycStatus;
  verification_notes?: string;
}
export interface CustomerListParams {
  search?: string;
  kyc_status?: KycStatus;
  risk_category?: RiskCategory;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface LoanApplicationResponse {
  id: string;
  application_number: string;
  customer_id: string;
  customer_name?: string;
  loan_type: LoanType;
  requested_amount: number;
  approved_amount?: number | null;
  interest_rate?: number | null;
  tenure_months: number;
  purpose: string;
  status: LoanStatus;
  collateral_description?: string | null;
  collateral_value?: number | null;
  rejection_reason?: string | null;
  created_at: string;
  updated_at: string;
}
export interface LoanApplicationListResponse {
  items: LoanApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface LoanApplicationCreateRequest {
  customer_id: string;
  loan_type: LoanType;
  requested_amount: number;
  tenure_months: number;
  purpose: string;
  collateral_description?: string;
  collateral_value?: number;
}
export interface LoanApplicationUpdateRequest {
  requested_amount?: number;
  tenure_months?: number;
  purpose?: string;
  collateral_description?: string;
  collateral_value?: number;
}
export interface LoanApprovalRequest {
  approved_amount: number;
  interest_rate: number;
  approval_notes?: string;
}
export interface LoanRejectionRequest {
  rejection_reason: string;
}
export interface LoanApplicationListParams {
  search?: string;
  status?: LoanStatus;
  loan_type?: LoanType;
  customer_id?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface DocumentResponse {
  id: string;
  customer_id: string;
  customer_name?: string;
  loan_application_id?: string | null;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  file_size_bytes?: number;
  mime_type?: string;
  file_hash?: string;
  verification_status?: VerificationStatus;
  verification_notes?: string | null;
  verified_at?: string | null;
  created_at: string;
  updated_at: string;
}
export interface DocumentListResponse {
  items: DocumentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DocumentCreateRequest {
  customer_id: string;
  loan_application_id?: string;
  document_type: DocumentType;
  file_name: string;
  file_url: string;
  file_size_bytes?: number;
  mime_type?: string;
}
export interface DocumentVerificationRequest {
  verification_status: 'VERIFIED' | 'REJECTED';
  verification_notes?: string;
}
export interface DocumentListParams {
  customer_id?: string;
  loan_application_id?: string;
  document_type?: DocumentType;
  verification_status?: VerificationStatus;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface DashboardStatsResponse {
  total_customers: number;
  customers_pending_kyc: number;
  customers_verified: number;
  total_loan_applications: number;
  applications_pending_review: number;
  applications_approved: number;
  applications_rejected: number;
  total_documents: number;
  documents_pending_verification: number;
  total_disbursed_amount: number;
}