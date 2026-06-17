export const POLICYHOLDER_STATUS_OPTIONS = ['active', 'inactive', 'suspended'] as const;
export type PolicyholderStatus = typeof POLICYHOLDER_STATUS_OPTIONS[number];

export const POLICY_TYPE_OPTIONS = ['auto', 'property', 'liability', 'health'] as const;
export type PolicyType = typeof POLICY_TYPE_OPTIONS[number];

export const CLAIM_STATUS_OPTIONS = ['draft', 'submitted', 'assigned', 'in_review', 'pending_approval', 'approved', 'denied', 'settlement_in_progress', 'paid', 'closed'] as const;
export type ClaimStatus = typeof CLAIM_STATUS_OPTIONS[number];

export const CLAIM_TYPE_OPTIONS = ['auto', 'property', 'liability', 'health'] as const;
export type ClaimType = typeof CLAIM_TYPE_OPTIONS[number];

export const ASSESSMENT_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'approved', 'rejected'] as const;
export type AssessmentStatus = typeof ASSESSMENT_STATUS_OPTIONS[number];

export const ASSESSMENT_TYPE_OPTIONS = ['initial', 'supplemental', 'final'] as const;
export type AssessmentType = typeof ASSESSMENT_TYPE_OPTIONS[number];

export const DAMAGE_SEVERITY_OPTIONS = ['minor', 'moderate', 'severe', 'total_loss'] as const;
export type DamageSeverity = typeof DAMAGE_SEVERITY_OPTIONS[number];

export const DOCUMENT_TYPE_OPTIONS = ['photo', 'report', 'invoice', 'receipt', 'police_report', 'medical_record', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const SETTLEMENT_STATUS_OPTIONS = ['draft', 'pending_approval', 'approved', 'rejected', 'processing', 'paid', 'failed'] as const;
export type SettlementStatus = typeof SETTLEMENT_STATUS_OPTIONS[number];

export const PAYMENT_METHOD_OPTIONS = ['ach', 'wire', 'check'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];

export const USER_ROLE_OPTIONS = ['policyholder', 'claims_processor', 'underwriter', 'settlement_specialist', 'finance', 'auditor', 'admin'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];

export const DECISION_OPTIONS = ['approved', 'rejected'] as const;
export type Decision = typeof DECISION_OPTIONS[number];

export interface PolicyholderResponse {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  address: string | null;
  policy_number: string;
  policy_type: PolicyType;
  status: PolicyholderStatus;
  created_at: string;
  updated_at: string;
}

export interface PolicyholderCreate {
  full_name: string;
  email: string;
  phone: string;
  address?: string;
  policy_number: string;
  policy_type?: PolicyType;
  status?: PolicyholderStatus;
}

export interface PolicyholderUpdate {
  full_name?: string;
  email?: string;
  phone?: string;
  address?: string;
  policy_type?: PolicyType;
  status?: PolicyholderStatus;
}

export interface ClaimResponse {
  id: string;
  claim_number: string;
  policyholder_id: string;
  policyholder_name: string;
  claim_type: ClaimType;
  loss_date: string;
  loss_location: string | null;
  description: string;
  estimated_amount: number | null;
  status: ClaimStatus;
  assigned_to_id: string | null;
  assigned_to_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClaimCreate {
  policyholder_id: string;
  claim_type: ClaimType;
  loss_date: string;
  loss_location?: string;
  description: string;
  estimated_amount?: number;
}

export interface ClaimUpdate {
  loss_date?: string;
  loss_location?: string;
  description?: string;
  estimated_amount?: number;
  status?: ClaimStatus;
  assigned_to_id?: string | null;
}

export interface AssessmentResponse {
  id: string;
  claim_id: string;
  claim_number: string;
  assessor_id: string | null;
  assessor_name: string | null;
  assessment_type: AssessmentType;
  damage_description: string;
  damage_severity: DamageSeverity | null;
  recommended_amount: number | null;
  reserve_amount: number | null;
  approved_amount: number | null;
  status: AssessmentStatus;
  notes: string | null;
  assessment_date: string;
  created_at: string;
  updated_at: string;
}

export interface AssessmentCreate {
  claim_id: string;
  assessor_id?: string;
  assessment_type: AssessmentType;
  damage_description: string;
  damage_severity?: DamageSeverity;
  recommended_amount?: number;
  reserve_amount?: number;
  notes?: string;
}

export interface AssessmentUpdate {
  damage_description?: string;
  damage_severity?: DamageSeverity;
  recommended_amount?: number;
  reserve_amount?: number;
  notes?: string;
  status?: AssessmentStatus;
}

export interface DocumentResponse {
  id: string;
  claim_id: string;
  claim_number: string;
  file_name: string;
  document_type: DocumentType;
  file_url: string;
  file_size: number | null;
  mime_type: string | null;
  description: string | null;
  uploaded_by_id: string | null;
  uploaded_by_name: string | null;
  created_at: string;
}

export interface DocumentCreate {
  claim_id: string;
  file_name: string;
  document_type: DocumentType;
  file_url: string;
  file_size?: number;
  mime_type?: string;
  description?: string;
}

export interface SettlementResponse {
  id: string;
  claim_id: string;
  claim_number: string;
  settlement_amount: number;
  payment_method: PaymentMethod;
  payee_name: string | null;
  payee_account: string | null;
  status: SettlementStatus;
  notes: string | null;
  approved_by_id: string | null;
  approved_by_name: string | null;
  approved_at: string | null;
  paid_at: string | null;
  payment_reference: string | null;
  created_at: string;
  updated_at: string;
}

export interface SettlementCreate {
  claim_id: string;
  settlement_amount: number;
  payment_method: PaymentMethod;
  payee_name?: string;
  payee_account?: string;
  notes?: string;
}

export interface SettlementUpdate {
  settlement_amount?: number;
  payment_method?: PaymentMethod;
  payee_name?: string;
  payee_account?: string;
  notes?: string;
}

export interface UserResponse {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  department: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserCreate {
  full_name: string;
  email: string;
  role: UserRole;
  department?: string;
  is_active?: boolean;
}

export interface UserUpdate {
  full_name?: string;
  email?: string;
  role?: UserRole;
  department?: string;
  is_active?: boolean;
}

export interface DashboardStats {
  total_claims: number;
  pending_claims: number;
  in_review_claims: number;
  approved_claims: number;
  total_settlements: number;
  pending_settlements: number;
  paid_settlements: number;
  total_settlement_amount: number;
  pending_assessments: number;
  active_policyholders: number;
}

export interface PolicyholderListParams {
  search?: string;
  status?: PolicyholderStatus;
  sort_by?: 'full_name' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ClaimListParams {
  search?: string;
  status?: ClaimStatus;
  claim_type?: ClaimType;
  policyholder_id?: string;
  assigned_to_id?: string;
  sort_by?: 'claim_number' | 'loss_date' | 'created_at' | 'estimated_amount';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface AssessmentListParams {
  claim_id?: string;
  status?: AssessmentStatus;
  assessor_id?: string;
  sort_by?: 'created_at' | 'assessment_date' | 'recommended_amount';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface DocumentListParams {
  claim_id?: string;
  document_type?: DocumentType;
  sort_by?: 'file_name' | 'created_at' | 'file_size';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface SettlementListParams {
  claim_id?: string;
  status?: SettlementStatus;
  payment_method?: PaymentMethod;
  sort_by?: 'created_at' | 'settlement_amount' | 'approved_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface UserListParams {
  search?: string;
  role?: UserRole;
  is_active?: boolean;
  sort_by?: 'full_name' | 'email' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ListResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}