export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: {
    id: string;
    email: string;
    role: 'member' | 'admin';
  };
}

export const MEMBER_STATUS_OPTIONS = ['active', 'inactive', 'suspended'] as const;
export type MemberStatus = typeof MEMBER_STATUS_OPTIONS[number];

export interface MemberResponse {
  id: string;
  member_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  address?: string | null;
  status: MemberStatus;
  plan_id: string;
  enrollment_date?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateMemberRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  address?: string | null;
  plan_id: string;
  enrollment_date?: string | null;
}

export interface UpdateMemberRequest {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  address?: string | null;
  status?: MemberStatus;
}

export interface MemberListResponse {
  items: MemberResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface MemberListParams {
  search?: string;
  status?: string;
  plan_id?: string;
  page?: number;
  page_size?: number;
}

export const RELATIONSHIP_OPTIONS = ['spouse', 'child', 'domestic_partner'] as const;
export type Relationship = typeof RELATIONSHIP_OPTIONS[number];

export interface DependentResponse {
  id: string;
  member_id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  relationship: Relationship;
  is_covered: boolean;
  coverage_start_date?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateDependentRequest {
  member_id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  relationship: Relationship;
  is_covered?: boolean;
  coverage_start_date?: string | null;
}

export interface UpdateDependentRequest {
  first_name?: string;
  last_name?: string;
  relationship?: Relationship;
  is_covered?: boolean;
  coverage_start_date?: string | null;
}

export interface DependentListResponse {
  items: DependentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DependentListParams {
  member_id?: string;
  relationship?: string;
  page?: number;
  page_size?: number;
}

export interface CoverageResponse {
  id: string;
  member_id: string;
  plan_id: string;
  policy_number: string;
  effective_date: string;
  termination_date?: string | null;
  deductible_individual: number;
  deductible_family: number;
  out_of_pocket_max_individual: number;
  out_of_pocket_max_family: number;
  copay_primary_care: number;
  copay_specialist: number;
  deductible_met_individual: number;
  deductible_met_family: number;
  created_at: string;
  updated_at: string;
}

export const CLAIM_STATUS_OPTIONS = ['submitted', 'processing', 'approved', 'denied', 'paid'] as const;
export type ClaimStatus = typeof CLAIM_STATUS_OPTIONS[number];

export interface ClaimResponse {
  id: string;
  member_id: string;
  claim_number: string;
  service_date: string;
  provider_name: string;
  provider_npi?: string | null;
  diagnosis: string;
  procedure_code?: string | null;
  total_amount: number;
  covered_amount: number;
  member_responsibility: number;
  status: ClaimStatus;
  processed_date?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClaimListResponse {
  items: ClaimResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ClaimListParams {
  status?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export const PLAN_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type PlanStatus = typeof PLAN_STATUS_OPTIONS[number];

export const PLAN_TYPE_OPTIONS = ['individual', 'family', 'employer'] as const;
export type PlanType = typeof PLAN_TYPE_OPTIONS[number];

export interface PlanResponse {
  id: string;
  plan_name: string;
  plan_code: string;
  plan_type: PlanType;
  description?: string | null;
  monthly_premium: number;
  deductible_individual: number;
  deductible_family: number;
  out_of_pocket_max_individual: number;
  out_of_pocket_max_family: number;
  copay_primary_care: number;
  copay_specialist: number;
  status: PlanStatus;
  created_at: string;
  updated_at: string;
}

export interface CreatePlanRequest {
  plan_name: string;
  plan_code: string;
  plan_type: PlanType;
  description?: string | null;
  monthly_premium: number;
  deductible_individual: number;
  deductible_family: number;
  out_of_pocket_max_individual: number;
  out_of_pocket_max_family: number;
  copay_primary_care: number;
  copay_specialist: number;
}

export interface UpdatePlanRequest {
  plan_name?: string;
  description?: string | null;
  monthly_premium?: number;
  deductible_individual?: number;
  deductible_family?: number;
  out_of_pocket_max_individual?: number;
  out_of_pocket_max_family?: number;
  copay_primary_care?: number;
  copay_specialist?: number;
  status?: PlanStatus;
}

export interface PlanListResponse {
  items: PlanResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface PlanListParams {
  status?: string;
  plan_type?: string;
  page?: number;
  page_size?: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}