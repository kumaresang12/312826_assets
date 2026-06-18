export const CUSTOMER_STATUS_OPTIONS = ['active', 'inactive', 'suspended'] as const;
export type CustomerStatus = typeof CUSTOMER_STATUS_OPTIONS[number];
export const EMPLOYMENT_TYPE_OPTIONS = ['salaried', 'self_employed', 'business', 'retired'] as const;
export type EmploymentType = typeof EMPLOYMENT_TYPE_OPTIONS[number];
export const LOAN_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'disbursed'] as const;
export type LoanStatus = typeof LOAN_STATUS_OPTIONS[number];
export const LOAN_PURPOSE_OPTIONS = ['personal', 'medical', 'education', 'home_improvement', 'debt_consolidation', 'other'] as const;
export type LoanPurpose = typeof LOAN_PURPOSE_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['identity_proof', 'address_proof', 'income_proof', 'bank_statement', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];
export const DOCUMENT_STATUS_OPTIONS = ['pending', 'verified', 'rejected'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];
export const DOCUMENT_VERIFICATION_STATUS_OPTIONS = ['verified', 'rejected'] as const;
export type DocumentVerificationStatus = typeof DOCUMENT_VERIFICATION_STATUS_OPTIONS[number];
export const EMI_STATUS_OPTIONS = ['pending', 'paid', 'overdue'] as const;
export type EMIStatus = typeof EMI_STATUS_OPTIONS[number];
export interface Customer {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  pan_number: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  employment_type: EmploymentType;
  monthly_income: number;
  status: CustomerStatus;
  created_at: string;
  updated_at: string;
}
export interface CustomerCreate {
  full_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  pan_number: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  employment_type: EmploymentType;
  monthly_income: number;
}
export interface CustomerUpdate {
  full_name?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  employment_type?: EmploymentType;
  monthly_income?: number;
  status?: CustomerStatus;
}
export interface CustomerListParams {
  search?: string;
  status?: CustomerStatus;
  sort_by?: 'created_at' | 'full_name' | 'email';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface CustomerListResponse {
  items: Customer[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface LoanApplication {
  id: string;
  application_number: string;
  customer_id: string;
  customer_name: string;
  loan_amount: number;
  loan_tenure_months: number;
  interest_rate: number;
  purpose: LoanPurpose;
  employer_name: string;
  employment_tenure_months: number;
  bank_account_number: string;
  bank_ifsc: string;
  status: LoanStatus;
  credit_score: number | null;
  approved_amount: number | null;
  rejection_reason: string | null;
  reviewer_notes: string | null;
  submitted_at: string | null;
  reviewed_at: string | null;
  disbursed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface LoanApplicationCreate {
  customer_id: string;
  loan_amount: number;
  loan_tenure_months: number;
  purpose: LoanPurpose;
  employer_name: string;
  employment_tenure_months: number;
  bank_account_number: string;
  bank_ifsc: string;
}
export interface LoanApplicationUpdate {
  loan_amount?: number;
  loan_tenure_months?: number;
  purpose?: LoanPurpose;
  employer_name?: string;
  employment_tenure_months?: number;
  bank_account_number?: string;
  bank_ifsc?: string;
}
export interface LoanApplicationListParams {
  search?: string;
  customer_id?: string;
  status?: LoanStatus;
  sort_by?: 'created_at' | 'loan_amount' | 'application_number';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface LoanApplicationListResponse {
  items: LoanApplication[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ApprovalDecision {
  approved_amount: number;
  interest_rate: number;
  reviewer_notes?: string;
}
export interface RejectionDecision {
  rejection_reason: string;
  reviewer_notes?: string;
}
export interface Document {
  id: string;
  application_id: string;
  document_type: DocumentType;
  file_name: string;
  file_size_bytes: number;
  mime_type: string;
  storage_path: string;
  status: DocumentStatus;
  verification_notes: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface DocumentCreate {
  application_id: string;
  document_type: DocumentType;
  file_name: string;
  file_size_bytes: number;
  mime_type: string;
  storage_path: string;
}
export interface DocumentVerification {
  status: DocumentVerificationStatus;
  verification_notes?: string;
}
export interface DocumentListParams {
  application_id?: string;
  document_type?: DocumentType;
  status?: DocumentStatus;
  page?: number;
  page_size?: number;
}
export interface DocumentListResponse {
  items: Document[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface EMISchedule {
  id: string;
  application_id: string;
  installment_number: number;
  due_date: string;
  principal_amount: number;
  interest_amount: number;
  total_amount: number;
  outstanding_balance: number;
  status: EMIStatus;
  paid_at: string | null;
  payment_reference: string | null;
  created_at: string;
  updated_at: string;
}
export interface EMIPayment {
  payment_reference: string;
}
export interface EMIScheduleListParams {
  application_id?: string;
  status?: EMIStatus;
  page?: number;
  page_size?: number;
}
export interface EMIScheduleListResponse {
  items: EMISchedule[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_applications: number;
  pending_review: number;
  approved_this_month: number;
  rejected_this_month: number;
  total_disbursed_amount: number;
  total_customers: number;
  overdue_emis: number;
}