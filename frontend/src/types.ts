export const CUSTOMER_STATUS_OPTIONS = ['pending', 'active', 'suspended', 'inactive'] as const;
export type CustomerStatus = typeof CUSTOMER_STATUS_OPTIONS[number];
export const EMPLOYMENT_STATUS_OPTIONS = ['employed', 'self_employed', 'unemployed', 'retired', 'student'] as const;
export type EmploymentStatus = typeof EMPLOYMENT_STATUS_OPTIONS[number];
export const CONTACT_METHOD_OPTIONS = ['email', 'phone', 'mail'] as const;
export type ContactMethod = typeof CONTACT_METHOD_OPTIONS[number];
export const BILLING_STATUS_OPTIONS = ['draft', 'pending', 'paid', 'overdue', 'cancelled'] as const;
export type BillingStatus = typeof BILLING_STATUS_OPTIONS[number];
export const PAYMENT_METHOD_OPTIONS = ['credit_card', 'bank_transfer', 'check', 'auto_pay'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];
export const CLAIM_STATUS_OPTIONS = ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'closed'] as const;
export type ClaimStatus = typeof CLAIM_STATUS_OPTIONS[number];
export const CLAIM_TYPE_OPTIONS = ['medical', 'dental', 'vision', 'pharmacy', 'other'] as const;
export type ClaimType = typeof CLAIM_TYPE_OPTIONS[number];
export interface CustomerResponse {
  id: string;
  customer_number: string;
  full_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  ssn_last_four: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state: string;
  zip_code: string;
  country: string;
  employer_name: string | null;
  employment_status: EmploymentStatus;
  annual_income: number | null;
  preferred_contact_method: ContactMethod;
  status: CustomerStatus;
  created_at: string;
  updated_at: string;
}
export interface CustomerCreateRequest {
  full_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  ssn_last_four?: string;
  address_line1: string;
  address_line2?: string | null;
  city: string;
  state: string;
  zip_code: string;
  country: string;
  employer_name?: string | null;
  employment_status?: EmploymentStatus;
  annual_income?: number | null;
  preferred_contact_method?: ContactMethod;
}
export interface CustomerUpdateRequest {
  full_name?: string;
  email?: string;
  phone?: string;
  address_line1?: string;
  address_line2?: string | null;
  city?: string;
  state?: string;
  zip_code?: string;
  country?: string;
  employer_name?: string | null;
  employment_status?: EmploymentStatus;
  annual_income?: number | null;
  preferred_contact_method?: ContactMethod;
  status?: CustomerStatus;
}
export interface CustomerListParams {
  search?: string;
  status?: CustomerStatus;
  sort_by?: 'created_at' | 'full_name' | 'status';
  order?: 'asc' | 'desc';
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
export interface BillingRecordResponse {
  id: string;
  invoice_number: string;
  customer_id: string;
  customer_name: string;
  billing_period_start: string;
  billing_period_end: string;
  amount: number;
  tax_amount: number;
  total_amount: number;
  due_date: string;
  paid_date: string | null;
  payment_method: PaymentMethod | null;
  status: BillingStatus;
  is_overdue: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface BillingRecordCreateRequest {
  customer_id: string;
  billing_period_start: string;
  billing_period_end: string;
  amount: number;
  tax_amount?: number;
  due_date: string;
  payment_method?: PaymentMethod | null;
  notes?: string | null;
}
export interface BillingRecordUpdateRequest {
  amount?: number;
  tax_amount?: number;
  due_date?: string;
  payment_method?: PaymentMethod | null;
  status?: BillingStatus;
  paid_date?: string | null;
  notes?: string | null;
}
export interface BillingListParams {
  customer_id?: string;
  status?: BillingStatus;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'due_date' | 'amount' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface BillingListResponse {
  items: BillingRecordResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ClaimResponse {
  id: string;
  claim_number: string;
  customer_id: string;
  customer_name: string;
  claim_type: ClaimType;
  service_date: string;
  provider_name: string;
  provider_npi: string | null;
  diagnosis_code: string | null;
  procedure_code: string | null;
  claim_amount: number;
  approved_amount: number | null;
  description: string;
  status: ClaimStatus;
  submitted_at: string | null;
  reviewed_at: string | null;
  reviewer_notes: string | null;
  supporting_documents: string[] | null;
  created_at: string;
  updated_at: string;
}
export interface ClaimCreateRequest {
  customer_id: string;
  claim_type: ClaimType;
  service_date: string;
  provider_name: string;
  provider_npi?: string | null;
  diagnosis_code?: string | null;
  procedure_code?: string | null;
  claim_amount: number;
  description: string;
  supporting_documents?: string[] | null;
}
export interface ClaimUpdateRequest {
  claim_type?: ClaimType;
  service_date?: string;
  provider_name?: string;
  provider_npi?: string | null;
  diagnosis_code?: string | null;
  procedure_code?: string | null;
  claim_amount?: number;
  description?: string;
  supporting_documents?: string[] | null;
}
export interface ClaimListParams {
  customer_id?: string;
  status?: ClaimStatus;
  claim_type?: ClaimType;
  search?: string;
  sort_by?: 'created_at' | 'submitted_at' | 'claim_amount' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ClaimListResponse {
  items: ClaimResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStatsResponse {
  total_customers: number;
  active_customers: number;
  pending_customers: number;
  total_billing_records: number;
  pending_invoices: number;
  overdue_invoices: number;
  total_claims: number;
  pending_claims: number;
  approved_claims: number;
  total_revenue: number;
  outstanding_balance: number;
}