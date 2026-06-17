export const POLICYHOLDER_STATUS_OPTIONS = ['active', 'inactive', 'suspended'] as const;
export type PolicyholderStatus = typeof POLICYHOLDER_STATUS_OPTIONS[number];
export const COVERAGE_TYPE_OPTIONS = ['individual', 'family', 'group'] as const;
export type CoverageType = typeof COVERAGE_TYPE_OPTIONS[number];
export const CLAIM_STATUS_OPTIONS = ['submitted', 'in_review', 'pending_approval', 'approved', 'denied', 'paid', 'appealed'] as const;
export type ClaimStatus = typeof CLAIM_STATUS_OPTIONS[number];
export const WORKFLOW_STAGE_OPTIONS = ['intake', 'eligibility', 'medical_review', 'approval', 'payment', 'closed'] as const;
export type WorkflowStage = typeof WORKFLOW_STAGE_OPTIONS[number];
export const CLAIM_PRIORITY_OPTIONS = ['standard', 'complex', 'high_risk'] as const;
export type ClaimPriority = typeof CLAIM_PRIORITY_OPTIONS[number];
export const CLAIM_TYPE_OPTIONS = ['inpatient', 'outpatient', 'pharmacy', 'dental', 'vision', 'mental_health'] as const;
export type ClaimType = typeof CLAIM_TYPE_OPTIONS[number];
export const APPROVAL_LEVEL_OPTIONS = ['L1', 'L2', 'medical_reviewer'] as const;
export type ApprovalLevel = typeof APPROVAL_LEVEL_OPTIONS[number];
export const PAYMENT_STATUS_OPTIONS = ['pending', 'processing', 'completed', 'failed', 'refunded'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];
export const PAYMENT_METHOD_OPTIONS = ['ach', 'wire', 'eft', 'check'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];
export const WORKFLOW_ACTION_OPTIONS = ['approve', 'deny', 'escalate', 'request_info'] as const;
export type WorkflowAction = typeof WORKFLOW_ACTION_OPTIONS[number];
export interface PolicyholderResponse {
  id: string;
  member_id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  email: string;
  phone: string | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  country: string;
  status: PolicyholderStatus;
  coverage_type: CoverageType;
  coverage_start_date: string;
  coverage_end_date: string | null;
  annual_deductible: number;
  deductible_met: number;
  out_of_pocket_max: number;
  out_of_pocket_spent: number;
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
  address_line2?: string | null;
  city?: string;
  state?: string;
  postal_code?: string;
  country?: string;
  coverage_type: CoverageType;
  coverage_start_date: string;
  coverage_end_date?: string | null;
  annual_deductible?: number;
  out_of_pocket_max?: number;
}
export interface PolicyholderUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  address_line1?: string;
  address_line2?: string | null;
  city?: string;
  state?: string;
  postal_code?: string;
  country?: string;
  status?: PolicyholderStatus;
  coverage_type?: CoverageType;
  coverage_end_date?: string | null;
  annual_deductible?: number;
  out_of_pocket_max?: number;
}
export interface PolicyholderListParams {
  search?: string;
  status?: PolicyholderStatus;
  coverage_type?: CoverageType;
  sort_by?: 'created_at' | 'last_name' | 'member_id';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PolicyholderListResponse {
  items: PolicyholderResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface EligibilityResult {
  eligible: boolean;
  coverage_active: boolean;
  coverage_start_date: string;
  coverage_end_date: string | null;
  remaining_deductible: number;
  out_of_pocket_max_remaining: number;
}
export interface ClaimResponse {
  id: string;
  claim_number: string;
  policyholder_id: string;
  policyholder_name: string;
  member_id: string;
  service_date: string;
  claim_type: ClaimType;
  diagnosis_code: string;
  diagnosis_description: string | null;
  procedure_code: string;
  procedure_description: string | null;
  claim_amount: number;
  approved_amount: number | null;
  provider_name: string;
  provider_npi: string | null;
  facility_name: string | null;
  status: ClaimStatus;
  workflow_stage: WorkflowStage;
  priority: ClaimPriority;
  approval_level: ApprovalLevel | null;
  notes: string | null;
  denial_reason: string | null;
  created_at: string;
  updated_at: string;
}
export interface ClaimCreate {
  policyholder_id: string;
  service_date: string;
  claim_type: ClaimType;
  diagnosis_code: string;
  diagnosis_description?: string;
  procedure_code: string;
  procedure_description?: string;
  claim_amount: number;
  provider_name: string;
  provider_npi?: string;
  facility_name?: string | null;
  notes?: string | null;
}
export interface ClaimUpdate {
  diagnosis_code?: string;
  diagnosis_description?: string;
  procedure_code?: string;
  procedure_description?: string;
  claim_amount?: number;
  approved_amount?: number;
  provider_name?: string;
  provider_npi?: string;
  facility_name?: string | null;
  notes?: string | null;
  denial_reason?: string | null;
}
export interface ClaimListParams {
  search?: string;
  status?: ClaimStatus;
  policyholder_id?: string;
  workflow_stage?: WorkflowStage;
  priority?: ClaimPriority;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'claim_amount' | 'claim_number';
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
export interface WorkflowAdvanceRequest {
  action: WorkflowAction;
  notes?: string;
}
export interface PaymentResponse {
  id: string;
  payment_reference: string;
  claim_id: string;
  claim_number: string;
  amount: number;
  payment_method: PaymentMethod;
  payee_name: string;
  payee_account_last_four: string | null;
  status: PaymentStatus;
  payment_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface PaymentCreate {
  claim_id: string;
  amount: number;
  payment_method: PaymentMethod;
  payee_name: string;
  payee_account_last_four?: string | null;
  notes?: string | null;
}
export interface PaymentUpdate {
  status?: PaymentStatus;
  payment_date?: string | null;
  notes?: string | null;
}
export interface PaymentListParams {
  search?: string;
  status?: PaymentStatus;
  claim_id?: string;
  payment_method?: PaymentMethod;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'amount' | 'payment_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PaymentListResponse {
  items: PaymentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_claims: number;
  claims_in_review: number;
  pending_approvals: number;
  claims_paid_this_month: number;
  total_paid_amount: number;
  average_processing_days: number;
  approval_rate: number;
  active_policyholders: number;
}