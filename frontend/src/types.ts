export const CLAIM_STATUS_OPTIONS = ['draft', 'submitted', 'assigned', 'in_review', 'pending_approval', 'approved', 'denied', 'settled', 'closed'] as const;
export type ClaimStatus = typeof CLAIM_STATUS_OPTIONS[number];

export const CLAIM_TYPE_OPTIONS = ['auto', 'property', 'liability', 'health'] as const;
export type ClaimType = typeof CLAIM_TYPE_OPTIONS[number];

export const ASSESSMENT_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'approved', 'rejected'] as const;
export type AssessmentStatus = typeof ASSESSMENT_STATUS_OPTIONS[number];

export const SETTLEMENT_STATUS_OPTIONS = ['pending', 'approved', 'paid', 'cancelled'] as const;
export type SettlementStatus = typeof SETTLEMENT_STATUS_OPTIONS[number];

export const PAYMENT_METHOD_OPTIONS = ['ach', 'wire', 'check'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];

export const DOCUMENT_TYPE_OPTIONS = ['photo', 'invoice', 'police_report', 'medical_record', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export const USER_ROLE_OPTIONS = ['policyholder', 'claims_processor', 'underwriter', 'settlement_specialist', 'finance', 'auditor'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];

export interface PolicyholderResponse {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  policy_number: string;
  address: string | null;
  created_at: string;
  updated_at: string;
}

export interface PolicyholderCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  policy_number: string;
  address?: string;
}

export interface PolicyholderUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  address?: string;
}

export interface ClaimResponse {
  id: string;
  claim_number: string;
  policyholder_id: string;
  policyholder_name: string;
  claim_type: ClaimType;
  status: ClaimStatus;
  loss_date: string;
  loss_description: string;
  loss_amount: number;
  loss_location: string | null;
  assigned_to_id: string | null;
  assigned_to_name: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClaimCreate {
  policyholder_id: string;
  claim_type: ClaimType;
  loss_date: string;
  loss_description: string;
  loss_amount: number;
  loss_location?: string;
}

export interface ClaimUpdate {
  loss_description?: string;
  loss_amount?: number;
  loss_location?: string;
  notes?: string;
}

export interface AssessmentResponse {
  id: string;
  claim_id: string;
  claim_number: string;
  status: AssessmentStatus;
  damage_description: string;
  estimated_repair_cost: number;
  reserve_amount: number;
  liability_percentage: number | null;
  adjuster_notes: string | null;
  approval_notes: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface AssessmentCreate {
  claim_id: string;
  damage_description: string;
  estimated_repair_cost: number;
  reserve_amount: number;
  liability_percentage?: number;
  adjuster_notes?: string;
}

export interface AssessmentUpdate {
  damage_description?: string;
  estimated_repair_cost?: number;
  reserve_amount?: number;
  liability_percentage?: number;
  adjuster_notes?: string;
}

export interface SettlementResponse {
  id: string;
  claim_id: string;
  claim_number: string;
  status: SettlementStatus;
  settlement_amount: number;
  payee_name: string;
  payment_method: PaymentMethod | null;
  payment_reference: string | null;
  payment_date: string | null;
  approval_notes: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface SettlementCreate {
  claim_id: string;
  settlement_amount: number;
  payee_name: string;
  payment_method?: PaymentMethod;
  notes?: string;
}

export interface SettlementUpdate {
  settlement_amount?: number;
  payee_name?: string;
  payment_method?: PaymentMethod;
  notes?: string;
}

export interface DocumentResponse {
  id: string;
  claim_id: string;
  file_name: string;
  document_type: DocumentType;
  file_url: string;
  file_size: number | null;
  description: string | null;
  created_at: string;
}

export interface DocumentCreate {
  claim_id: string;
  file_name: string;
  document_type: DocumentType;
  file_url: string;
  file_size?: number;
  description?: string;
}

export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserCreate {
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
}

export interface UserUpdate {
  first_name?: string;
  last_name?: string;
  role?: UserRole;
  is_active?: boolean;
}

export interface DashboardStats {
  total_claims: number;
  pending_claims: number;
  approved_claims: number;
  total_settlements: number;
  pending_settlements: number;
  total_paid_amount: number;
  claims_by_type: Array<{ claim_type: string; count: number }>;
  claims_by_status: Array<{ status: string; count: number }>;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ClaimListParams {
  search?: string;
  status?: ClaimStatus;
  policyholder_id?: string;
  assigned_to_id?: string;
  claim_type?: ClaimType;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface PolicyholderListParams {
  search?: string;
  page?: number;
  page_size?: number;
}

export interface AssessmentListParams {
  claim_id?: string;
  status?: AssessmentStatus;
  page?: number;
  page_size?: number;
}

export interface SettlementListParams {
  claim_id?: string;
  status?: SettlementStatus;
  page?: number;
  page_size?: number;
}

export interface DocumentListParams {
  claim_id?: string;
  document_type?: DocumentType;
  page?: number;
  page_size?: number;
}

export interface UserListParams {
  search?: string;
  role?: UserRole;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}