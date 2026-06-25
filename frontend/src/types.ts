export const PROFILE_STATUS_OPTIONS = ['active', 'inactive', 'pending'] as const;
export type ProfileStatus = typeof PROFILE_STATUS_OPTIONS[number];
export const RELATIONSHIP_OPTIONS = ['spouse', 'child', 'parent', 'sibling', 'other'] as const;
export type Relationship = typeof RELATIONSHIP_OPTIONS[number];
export const WORKFLOW_TYPE_OPTIONS = ['profile_update', 'beneficiary_management', 'user_registration'] as const;
export type WorkflowType = typeof WORKFLOW_TYPE_OPTIONS[number];
export const SUBMISSION_STATUS_OPTIONS = ['pending', 'completed', 'failed', 'cancelled'] as const;
export type SubmissionStatus = typeof SUBMISSION_STATUS_OPTIONS[number];
export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];
export const COUNTRY_OPTIONS = ['US', 'CA', 'UK'] as const;
export type Country = typeof COUNTRY_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}
export interface ValidationResponse {
  is_valid: boolean;
  message?: string | null;
  field?: string | null;
}
export interface ProfileCreateRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  date_of_birth: string;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  country?: string;
}
export interface ProfileUpdateRequest {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string | null;
  date_of_birth?: string;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  country?: string;
  status?: ProfileStatus;
}
export interface ProfileResponse {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  date_of_birth: string;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  country: string;
  status: ProfileStatus;
  beneficiary_count?: number;
  created_at: string;
  updated_at: string;
}
export interface ProfileListParams {
  search?: string;
  status?: ProfileStatus;
  sort_by?: 'last_name' | 'email' | 'created_at' | 'updated_at';
  order?: SortOrder;
  page?: number;
  page_size?: number;
}
export interface ProfileListResponse {
  items: ProfileResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface BeneficiaryCreateRequest {
  profile_id: string;
  first_name: string;
  last_name: string;
  relationship: Relationship;
  percentage: number;
  date_of_birth?: string | null;
  email?: string | null;
  phone?: string | null;
}
export interface BeneficiaryUpdateRequest {
  first_name?: string;
  last_name?: string;
  relationship?: Relationship;
  percentage?: number;
  date_of_birth?: string | null;
  email?: string | null;
  phone?: string | null;
}
export interface BeneficiaryResponse {
  id: string;
  profile_id: string;
  first_name: string;
  last_name: string;
  relationship: Relationship;
  percentage: number;
  date_of_birth: string | null;
  email: string | null;
  phone: string | null;
  created_at: string;
  updated_at: string;
}
export interface BeneficiaryListParams {
  profile_id?: string;
  relationship?: Relationship;
  search?: string;
  sort_by?: 'last_name' | 'relationship' | 'percentage' | 'created_at';
  order?: SortOrder;
  page?: number;
  page_size?: number;
}
export interface BeneficiaryListResponse {
  items: BeneficiaryResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface WorkflowSubmissionCreateRequest {
  profile_id: string;
  workflow_type: WorkflowType;
  form_data: Record<string, unknown>;
}
export interface WorkflowSubmissionResponse {
  id: string;
  submission_number: string;
  profile_id: string;
  workflow_type: WorkflowType;
  status: SubmissionStatus;
  form_data?: Record<string, unknown>;
  error_message: string | null;
  submitted_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface WorkflowSubmissionListParams {
  profile_id?: string;
  workflow_type?: WorkflowType;
  status?: SubmissionStatus;
  date_from?: string;
  date_to?: string;
  sort_by?: 'submitted_at' | 'workflow_type' | 'status';
  order?: SortOrder;
  page?: number;
  page_size?: number;
}
export interface WorkflowSubmissionListResponse {
  items: WorkflowSubmissionResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}