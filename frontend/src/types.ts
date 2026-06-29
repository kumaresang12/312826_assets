export const STUDENT_TYPE_OPTIONS = ['first_year', 'transfer', 'graduate', 'international'] as const;
export type StudentType = typeof STUDENT_TYPE_OPTIONS[number];
export const ONBOARDING_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'suspended'] as const;
export type OnboardingStatus = typeof ONBOARDING_STATUS_OPTIONS[number];
export const VERIFICATION_STATUS_OPTIONS = ['unverified', 'pending_review', 'verified', 'rejected'] as const;
export type VerificationStatus = typeof VERIFICATION_STATUS_OPTIONS[number];
export const VERIFICATION_METHOD_OPTIONS = ['kba', 'photo_id', 'in_person'] as const;
export type VerificationMethod = typeof VERIFICATION_METHOD_OPTIONS[number];
export const VERIFICATION_RESULT_OPTIONS = ['pending', 'approved', 'rejected'] as const;
export type VerificationResult = typeof VERIFICATION_RESULT_OPTIONS[number];
export const CONSENT_STATUS_OPTIONS = ['active', 'revoked', 'expired'] as const;
export type ConsentStatus = typeof CONSENT_STATUS_OPTIONS[number];
export const DATA_CATEGORY_OPTIONS = ['academic_records', 'financial_aid', 'grades', 'contact_info', 'enrollment_status'] as const;
export type DataCategory = typeof DATA_CATEGORY_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['student', 'verification', 'consent'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export const ACTION_OPTIONS = ['created', 'updated', 'deleted', 'activated', 'verified', 'revoked', 'accessed'] as const;
export type AuditAction = typeof ACTION_OPTIONS[number];
export const ACTOR_TYPE_OPTIONS = ['system', 'admin', 'student'] as const;
export type ActorType = typeof ACTOR_TYPE_OPTIONS[number];
export interface StudentResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  student_type: StudentType;
  date_of_birth: string;
  phone_number: string | null;
  student_id_number: string | null;
  onboarding_status: OnboardingStatus;
  verification_status: VerificationStatus;
  email_verified: boolean;
  mfa_enabled: boolean;
  onboarding_progress: number;
  activation_sent_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface StudentCreate {
  email: string;
  first_name: string;
  last_name: string;
  student_type: StudentType;
  date_of_birth: string;
  phone_number?: string | null;
  student_id_number?: string | null;
}
export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  phone_number?: string | null;
  onboarding_status?: OnboardingStatus;
  mfa_enabled?: boolean;
}
export interface StudentListParams {
  search?: string;
  student_type?: StudentType;
  onboarding_status?: OnboardingStatus;
  verification_status?: VerificationStatus;
  sort_by?: 'created_at' | 'last_name' | 'onboarding_status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface StudentListResponse {
  items: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface VerificationResponse {
  id: string;
  student_id: string;
  student_name: string;
  method: VerificationMethod;
  status: VerificationResult;
  document_url: string | null;
  notes: string | null;
  reviewer_notes: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface VerificationCreate {
  student_id: string;
  method: VerificationMethod;
  ssn_last_four?: string | null;
  document_url?: string | null;
  notes?: string | null;
}
export interface VerificationUpdate {
  status?: VerificationResult;
  reviewer_notes?: string | null;
}
export interface VerificationListParams {
  student_id?: string;
  status?: VerificationResult;
  method?: VerificationMethod;
  sort_by?: 'created_at' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface VerificationListResponse {
  items: VerificationResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface ConsentResponse {
  id: string;
  student_id: string;
  student_name: string;
  third_party_name: string;
  third_party_email: string;
  data_categories: string[];
  purpose: string | null;
  status: ConsentStatus;
  expires_at: string;
  revoked_at: string | null;
  revocation_reason: string | null;
  created_at: string;
  updated_at: string;
}
export interface ConsentCreate {
  student_id: string;
  third_party_name: string;
  third_party_email: string;
  data_categories: DataCategory[];
  purpose?: string;
  expires_at: string;
}
export interface ConsentUpdate {
  data_categories?: DataCategory[];
  expires_at?: string;
}
export interface ConsentListParams {
  student_id?: string;
  status?: ConsentStatus;
  sort_by?: 'created_at' | 'expires_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ConsentListResponse {
  items: ConsentResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface AuditLogResponse {
  id: string;
  entity_type: EntityType;
  entity_id: string;
  action: AuditAction;
  actor_type: ActorType;
  actor_id: string | null;
  ip_address: string | null;
  changes: Record<string, unknown> | null;
  created_at: string;
}
export interface AuditLogListParams {
  entity_type?: EntityType;
  entity_id?: string;
  action?: AuditAction;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AuditLogListResponse {
  items: AuditLogResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardStats {
  total_students: number;
  pending_onboarding: number;
  completed_onboarding: number;
  pending_verifications: number;
  active_consents: number;
  onboarding_completion_rate: number;
  recent_activity: AuditLogResponse[];
}