export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface UserResponse {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  date_of_birth: string;
  status: 'pending' | 'verified' | 'inactive';
  created_at: string;
  updated_at: string;
}

export interface CreateUserRequest {
  first_name: string;
  last_name: string;
  email: string;
  date_of_birth: string;
  password: string;
}

export interface AddressRequest {
  street_address: string;
  address_line_2?: string;
  city: string;
  state_province: string;
  postal_code: string;
  country: string;
  address_type: 'billing' | 'shipping' | 'both';
}

export interface AddressResponse {
  id: string;
  user_id: string;
  street_address: string;
  address_line_2?: string;
  city: string;
  state_province: string;
  postal_code: string;
  country: string;
  address_type: 'billing' | 'shipping' | 'both';
  created_at: string;
  updated_at: string;
}

export interface GuardianRegistrationRequest {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  dependent: DependentRequest;
  consent_confirmed: boolean;
}

export interface GuardianResponse {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  status: 'pending' | 'verified' | 'inactive';
  created_at: string;
  updated_at: string;
}

export interface DependentRequest {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  relationship: 'child' | 'stepchild' | 'ward' | 'grandchild' | 'other';
}

export interface DependentResponse {
  id: string;
  guardian_id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  relationship: 'child' | 'stepchild' | 'ward' | 'grandchild' | 'other';
  age: number;
  created_at: string;
  updated_at: string;
}

export interface GuardianDashboardResponse {
  guardian: GuardianResponse;
  dependents: DependentResponse[];
  summary: {
    total_dependents: number;
    verified_dependents: number;
    pending_verification: number;
  };
}

export interface UsersListResponse {
  users: UserResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface UsersListParams {
  status?: 'pending' | 'verified' | 'inactive';
  search?: string;
  page?: number;
  page_size?: number;
}

export interface HealthCheckResponse {
  status: string;
}

export interface EmailCheckRequest {
  email: string;
}

export interface EmailCheckResponse {
  available: boolean;
  message: string;
}

export interface EmailVerificationRequest {
  token: string;
}

export interface EmailVerificationResponse {
  message: string;
}

export interface PasswordResetRequest {
  email: string;
}

export interface PasswordResetResponse {
  message: string;
}

export const STATUS_OPTIONS = ['pending', 'verified', 'inactive'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const ADDRESS_TYPE_OPTIONS = ['billing', 'shipping', 'both'] as const;
export type AddressType = typeof ADDRESS_TYPE_OPTIONS[number];

export const RELATIONSHIP_OPTIONS = ['child', 'stepchild', 'ward', 'grandchild', 'other'] as const;
export type Relationship = typeof RELATIONSHIP_OPTIONS[number];