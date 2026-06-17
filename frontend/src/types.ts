export const POLICYHOLDER_STATUS_OPTIONS = ['active', 'inactive', 'suspended'] as const;
export type PolicyholderStatus = typeof POLICYHOLDER_STATUS_OPTIONS[number];

export const COVERAGE_TYPE_OPTIONS = ['individual', 'family', 'group'] as const;
export type CoverageType = typeof COVERAGE_TYPE_OPTIONS[number];

export const CLAIM_STATUS_OPTIONS = ['submitted', 'under_review', 'pending_approval', 'approved', 'denied', 'paid'] as const;
export type ClaimStatus = typeof CLAIM_STATUS_OPTIONS[number];

export const WORKFLOW_STAGE_OPTIONS = ['intake', 'validation', 'triage', 'approval', 'payment', 'closed'] as const;
export type WorkflowStage = typeof WORKFLOW_STAGE_OPTIONS[number];

export const CLAIM_TYPE_OPTIONS = ['medical', 'dental', 'vision', 'pharmacy', 'mental_health'] as const;
export type ClaimType = typeof CLAIM_TYPE_OPTIONS[number];

export const APPROVAL_STATUS_OPTIONS = ['pending', 'approved', 'denied', 'escalated'] as const;
export type ApprovalStatus = typeof APPROVAL_STATUS_OPTIONS[number];

export const APPROVAL_LEVEL_OPTIONS = ['L1', 'L2', 'medical_reviewer'] as const;
export type ApprovalLevel = typeof APPROVAL_LEVEL_OPTIONS[number];

export const PAYMENT_STATUS_OPTIONS = ['pending', 'processing', 'completed', 'failed'] as const;
export type PaymentStatus = typeof PAYMENT_STATUS_OPTIONS[number];

export const PAYMENT_METHOD_OPTIONS = ['ACH', 'EFT', 'wire', 'check'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];

export const WORKFLOW_ACTION_OPTIONS = ['approve', 'deny', 'escalate', 'request_info'] as const;
export type WorkflowAction = typeof WORKFLOW_ACTION_OPTIONS[number];

export const APPROVAL_DECISION_OPTIONS = ['approved', 'denied', 'escalated'] as const;
export type ApprovalDecision = typeof APPROVAL_DECISION_OPTIONS[number];

export interface PolicyholderResponse {
  id: string;
  member_id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  email: string;
  phone: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  status: PolicyholderStatus;
  coverage_type: CoverageType;
  plan_name: string;
  effective_date: string;
  termination_date: string | null;
  deductible_amount: number;
  out_of_pocket_max: number;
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
  postal_code?: string;
  country?: string;
  coverage_type: CoverageType;
  plan_name?: string;
  effective_date?: string;
  termination_date?: string | null;
  deductible_amount?: number;
  out_of_pocket_max?: number;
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
  postal_code?: string;
  country?: string;
  status?: PolicyholderStatus;
  plan_name?: string;
  termination_date?: string | null;
  deductible_amount?: number;
  out_of_pocket_max?: number;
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

export interface EligibilityResult {
  eligible: boolean;
  coverage_type: string;
  effective_date: string;
  termination_date: string | null;
  remaining_deductible: number;
  out_of_pocket_max: number;
}

export interface ClaimResponse {
  id: string;
  claim_number: string;
  policyholder_id: string;
  policyholder_name: string;
  member_id: string;
  service_date: string;
  submitted_date: string;
  claim_type: ClaimType;
  diagnosis_code: string;
  diagnosis_description: string;
  procedure_code: string;
  procedure_description: string;
  billed_amount: number;
  allowed_amount: number | null;
  paid_amount: number | null;
  patient_responsibility: number | null;
  provider_name: string;
  provider_npi: string;
  facility_name: string | null;
  status: ClaimStatus;
  workflow_stage: WorkflowStage;
  notes: string | null;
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
  allowed_amount?: number;
  paid_amount?: number;
  patient_responsibility?: number;
  notes?: string;
}

export interface ClaimListParams {
  search?: string;
  status?: ClaimStatus;
  workflow_stage?: WorkflowStage;
  policyholder_id?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: 'claim_number' | 'submitted_date' | 'amount' | 'status';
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

export interface WorkflowAdvance {
  action: WorkflowAction;
  notes?: string;
}

export interface ApprovalResponse {
  id: string;
  claim_id: string;
  claim_number: string;
  claim_amount: number;
  approval_level: ApprovalLevel;
  status: ApprovalStatus;
  reviewer_name: string | null;
  decision_notes: string | null;
  adjusted_amount: number | null;
  sla_due_date: string;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface ApprovalCreate {
  claim_id: string;
  approval_level: ApprovalLevel;
  notes?: string;
}

export interface ApprovalUpdate {
  decision: ApprovalDecision;
  decision_notes?: string;
  adjusted_amount?: number;
}

export interface ApprovalListParams {
  search?: string;
  status?: ApprovalStatus;
  approval_level?: ApprovalLevel;
  claim_id?: string;
  sort_by?: 'created_at' | 'claim_amount' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ApprovalListResponse {
  items: ApprovalResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface PaymentResponse {
  id: string;
  payment_reference: string;
  claim_id: string;
  claim_number: string;
  amount: number;
  payment_method: PaymentMethod;
  status: PaymentStatus;
  payee_name: string;
  payee_account_last_four: string | null;
  transaction_reference: string | null;
  failure_reason: string | null;
  processed_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaymentCreate {
  claim_id: string;
  amount: number;
  payment_method: PaymentMethod;
  payee_name: string;
  payee_account_last_four?: string;
  notes?: string;
}

export interface PaymentUpdate {
  status?: PaymentStatus;
  transaction_reference?: string;
  failure_reason?: string;
  notes?: string;
}

export interface PaymentListParams {
  search?: string;
  status?: PaymentStatus;
  payment_method?: PaymentMethod;
  claim_id?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'amount' | 'status';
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
  pending_claims: number;
  approved_claims: number;
  denied_claims: number;
  pending_approvals: number;
  total_paid_amount: number;
  average_processing_days: number;
  active_policyholders: number;
}