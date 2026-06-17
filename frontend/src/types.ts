export const POLICYHOLDER_STATUS_OPTIONS = ['active', 'inactive', 'suspended'] as const;
export type PolicyholderStatus = typeof POLICYHOLDER_STATUS_OPTIONS[number];
export const PLAN_TYPE_OPTIONS = ['basic', 'standard', 'premium', 'platinum'] as const;
export type PlanType = typeof PLAN_TYPE_OPTIONS[number];
export const CLAIM_STATUS_OPTIONS = ['submitted', 'in_review', 'pending_approval', 'approved', 'denied', 'paid'] as const;
export type ClaimStatus = typeof CLAIM_STATUS_OPTIONS[number];
export const CLAIM_TYPE_OPTIONS = ['inpatient', 'outpatient', 'pharmacy', 'dental', 'vision'] as const;
export type ClaimType = typeof CLAIM_TYPE_OPTIONS[number];
export const APPROVAL_LEVEL_OPTIONS = ['L1', 'L2', 'medical_review'] as const;
export type ApprovalLevel = typeof APPROVAL_LEVEL_OPTIONS[number];
export const PAYMENT_STATUS_OPTIONS = ['pending', 'processing', 'completed', 'failed'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];
export const PAYMENT_METHOD_OPTIONS = ['ach', 'eft', 'wire', 'check'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];
export interface PolicyholderResponse {
  id: string;
  member_id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  email: string;
  phone: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  zip_code: string;
  country: string;
  plan_type: PlanType;
  coverage_start_date: string;
  coverage_end_date: string;
  group_number: string;
  status: PolicyholderStatus;
  created_at: string;
  updated_at: string;
}
export interface PolicyholderCreate {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  email: string;
  phone?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  country?: string;
  plan_type: PlanType;
  coverage_start_date?: string;
  coverage_end_date?: string;
  group_number?: string;
}
export interface PolicyholderUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  country?: string;
  plan_type?: PlanType;
  coverage_end_date?: string;
  status?: PolicyholderStatus;
}
export interface PolicyholderListParams {
  search?: string;
  status?: PolicyholderStatus;
  sort_by?: 'last_name' | 'member_id' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PolicyholderListResponse {
  items: PolicyholderResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface ClaimResponse {
  id: string;
  claim_number: string;
  policyholder_id: string;
  policyholder_name: string;
  member_id: string;
  claim_type: ClaimType;
  service_date: string;
  diagnosis_code: string;
  diagnosis_description: string;
  procedure_code: string;
  procedure_description: string;
  billed_amount: number;
  approved_amount: number | null;
  provider_name: string;
  provider_npi: string;
  facility_name: string;
  status: ClaimStatus;
  approval_level: ApprovalLevel | null;
  denial_reason: string | null;
  notes: string;
  submitted_at: string;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ClaimCreate {
  policyholder_id: string;
  claim_type: ClaimType;
  service_date: string;
  diagnosis_code: string;
  diagnosis_description?: string;
  procedure_code: string;
  procedure_description?: string;
  billed_amount: number;
  provider_name: string;
  provider_npi: string;
  facility_name?: string;
  notes?: string;
}
export interface ClaimUpdate {
  diagnosis_code?: string;
  diagnosis_description?: string;
  procedure_code?: string;
  procedure_description?: string;
  billed_amount?: number;
  provider_name?: string;
  provider_npi?: string;
  facility_name?: string;
  notes?: string;
}
export interface ClaimListParams {
  search?: string;
  status?: ClaimStatus;
  policyholder_id?: string;
  claim_type?: ClaimType;
  date_from?: string;
  date_to?: string;
  sort_by?: 'claim_number' | 'submitted_at' | 'amount' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ClaimListResponse {
  items: ClaimResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface ClaimApproval {
  approved_amount: number;
  approval_notes?: string;
}
export interface ClaimDenial {
  denial_reason: string;
}
export interface PaymentResponse {
  id: string;
  payment_number: string;
  claim_id: string;
  claim_number: string;
  amount: number;
  payment_method: PaymentMethod;
  payee_name: string;
  payee_account_last4: string;
  status: PaymentStatus;
  transaction_reference: string | null;
  payment_date: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}
export interface PaymentCreate {
  claim_id: string;
  amount: number;
  payment_method: PaymentMethod;
  payee_name: string;
  payee_account_last4?: string;
  notes?: string;
}
export interface PaymentUpdate {
  status?: PaymentStatus;
  transaction_reference?: string;
  notes?: string;
}
export interface PaymentListParams {
  claim_id?: string;
  status?: PaymentStatus;
  payment_method?: PaymentMethod;
  date_from?: string;
  date_to?: string;
  sort_by?: 'payment_date' | 'amount' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PaymentListResponse {
  items: PaymentResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardStats {
  total_claims: number;
  claims_submitted: number;
  claims_in_review: number;
  claims_pending_approval: number;
  claims_approved: number;
  claims_denied: number;
  claims_paid: number;
  total_billed_amount: number;
  total_approved_amount: number;
  total_paid_amount: number;
  active_policyholders: number;
  pending_payments: number;
}