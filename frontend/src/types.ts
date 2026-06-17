export const CLAIM_STATUS_OPTIONS = ['draft', 'submitted', 'assigned', 'in_review', 'approved', 'denied', 'settled', 'closed'] as const;
export type ClaimStatus = typeof CLAIM_STATUS_OPTIONS[number];
export const LOSS_TYPE_OPTIONS = ['auto', 'property', 'liability', 'health', 'other'] as const;
export type LossType = typeof LOSS_TYPE_OPTIONS[number];
export const ASSESSMENT_STATUS_OPTIONS = ['pending', 'in_progress', 'pending_approval', 'approved', 'denied'] as const;
export type AssessmentStatus = typeof ASSESSMENT_STATUS_OPTIONS[number];
export const SETTLEMENT_STATUS_OPTIONS = ['pending', 'in_progress', 'pending_approval', 'approved', 'paid', 'closed'] as const;
export type SettlementStatus = typeof SETTLEMENT_STATUS_OPTIONS[number];
export const PAYMENT_METHOD_OPTIONS = ['ach', 'wire', 'check'] as const;
export type PaymentMethod = typeof PAYMENT_METHOD_OPTIONS[number];
export const DOCUMENT_TYPE_OPTIONS = ['photo', 'police_report', 'medical_record', 'invoice', 'estimate', 'other'] as const;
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
  policy_number: string;
  loss_date: string;
  loss_type: LossType;
  loss_description: string;
  loss_location: string | null;
  estimated_amount: number | null;
  status: ClaimStatus;
  assigned_to_id: string | null;
  assigned_to_name: string | null;
  created_at: string;
  updated_at: string;
}
export interface ClaimCreate {
  policyholder_id: string;
  loss_date: string;
  loss_type: LossType;
  loss_description: string;
  loss_location?: string;
  estimated_amount?: number;
}
export interface ClaimUpdate {
  loss_description?: string;
  loss_location?: string;
  estimated_amount?: number;
  status?: ClaimStatus;
}
export interface AssessmentResponse {
  id: string;
  claim_id: string;
  claim_number: string;
  assessor_id: string | null;
  assessor_name: string | null;
  damage_description: string;
  reserve_amount: number;
  recommended_amount: number | null;
  assessment_notes: string | null;
  status: AssessmentStatus;
  approval_notes: string | null;
  denial_reason: string | null;
  created_at: string;
  updated_at: string;
}
export interface AssessmentCreate {
  claim_id: string;
  damage_description: string;
  reserve_amount: number;
  recommended_amount?: number;
  assessment_notes?: string;
}
export interface AssessmentUpdate {
  damage_description?: string;
  reserve_amount?: number;
  recommended_amount?: number;
  assessment_notes?: string;
}
export interface SettlementResponse {
  id: string;
  claim_id: string;
  claim_number: string;
  settlement_amount: number;
  payment_method: PaymentMethod;
  payee_name: string | null;
  settlement_notes: string | null;
  status: SettlementStatus;
  payment_reference: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface SettlementCreate {
  claim_id: string;
  settlement_amount: number;
  payment_method: PaymentMethod;
  payee_name?: string;
  settlement_notes?: string;
}
export interface SettlementUpdate {
  settlement_amount?: number;
  payment_method?: PaymentMethod;
  payee_name?: string;
  settlement_notes?: string;
}
export interface DocumentResponse {
  id: string;
  claim_id: string;
  file_name: string;
  document_type: DocumentType;
  file_url: string;
  file_size: number | null;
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
  description?: string;
}
export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  phone: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface UserCreate {
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  phone?: string;
}
export interface UserUpdate {
  first_name?: string;
  last_name?: string;
  role?: UserRole;
  phone?: string;
  is_active?: boolean;
}
export interface DashboardStats {
  total_claims: number;
  claims_by_status: Record<string, number>;
  pending_assessments: number;
  pending_settlements: number;
  total_reserved_amount: number;
  total_paid_amount: number;
}
export interface ClaimListParams {
  search?: string;
  status?: ClaimStatus;
  policyholder_id?: string;
  assigned_to_id?: string;
  sort_by?: 'created_at' | 'claim_number' | 'status' | 'loss_date';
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
export interface PolicyholderListParams {
  search?: string;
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
export interface AssessmentListParams {
  claim_id?: string;
  status?: AssessmentStatus;
  assessor_id?: string;
  sort_by?: 'created_at' | 'reserve_amount' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AssessmentListResponse {
  items: AssessmentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface SettlementListParams {
  claim_id?: string;
  status?: SettlementStatus;
  payment_method?: PaymentMethod;
  sort_by?: 'created_at' | 'settlement_amount' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface SettlementListResponse {
  items: SettlementResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DocumentListParams {
  claim_id?: string;
  document_type?: DocumentType;
  page?: number;
  page_size?: number;
}
export interface DocumentListResponse {
  items: DocumentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface UserListParams {
  search?: string;
  role?: UserRole;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface UserListResponse {
  items: UserResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}