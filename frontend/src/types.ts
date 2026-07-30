export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const ROLE_OPTIONS = ['admin', 'registration_staff'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const ACTION_TYPE_OPTIONS = ['CREATE', 'UPDATE', 'DELETE', 'VIEW', 'LOGIN', 'LOGOUT'] as const;
export type ActionType = typeof ACTION_TYPE_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['patient', 'user', 'session'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export const PATIENT_SORT_OPTIONS = ['patient_id', 'last_name', 'first_name', 'date_of_birth', 'created_at'] as const;
export type PatientSortBy = typeof PATIENT_SORT_OPTIONS[number];
export const USER_SORT_OPTIONS = ['username', 'email', 'role', 'created_at'] as const;
export type UserSortBy = typeof USER_SORT_OPTIONS[number];
export const AUDIT_SORT_OPTIONS = ['created_at', 'action_type', 'entity_type'] as const;
export type AuditSortBy = typeof AUDIT_SORT_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export interface LoginRequest {
  username: string;
  password: string;
}
export interface LoginResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: UserResponse;
  requires_password_change: boolean;
}
export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
}
export interface ResetPasswordRequest {
  new_password: string;
}
export interface PatientCreateRequest {
  first_name: string;
  last_name: string;
  middle_name?: string | null;
  preferred_name?: string | null;
  date_of_birth: string;
  gender: Gender;
  mobile_phone: string;
  email?: string | null;
  alternate_phone?: string | null;
  address_line_1: string;
  address_line_2?: string | null;
  city: string;
  state_province: string;
  postal_code: string;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  emergency_contact_relationship?: string | null;
}
export interface PatientUpdateRequest {
  first_name?: string;
  last_name?: string;
  middle_name?: string | null;
  preferred_name?: string | null;
  date_of_birth?: string;
  gender?: Gender;
  mobile_phone?: string;
  email?: string | null;
  alternate_phone?: string | null;
  address_line_1?: string;
  address_line_2?: string | null;
  city?: string;
  state_province?: string;
  postal_code?: string;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  emergency_contact_relationship?: string | null;
}
export interface PatientResponse {
  id: string;
  patient_id: string;
  first_name: string;
  last_name: string;
  middle_name: string | null;
  preferred_name: string | null;
  date_of_birth: string;
  gender: Gender;
  mobile_phone: string;
  email: string | null;
  alternate_phone: string | null;
  address_line_1: string;
  address_line_2: string | null;
  city: string;
  state_province: string;
  postal_code: string;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  emergency_contact_relationship: string | null;
  is_active: boolean;
  registered_by_id: string | null;
  registered_by_username: string | null;
  created_at: string;
  updated_at: string;
}
export interface PatientListParams {
  search?: string;
  gender?: Gender;
  city?: string;
  state_province?: string;
  is_active?: boolean;
  sort_by?: PatientSortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface PatientListResponse {
  items: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DuplicateCheckRequest {
  first_name: string;
  last_name: string;
  date_of_birth: string;
}
export interface PotentialDuplicate {
  id: string;
  patient_id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  similarity_score: number;
}
export interface DuplicateCheckResponse {
  has_potential_duplicates: boolean;
  potential_duplicates: PotentialDuplicate[];
}
export interface UserCreateRequest {
  username: string;
  email: string;
  password: string;
  role: Role;
  first_name?: string | null;
  last_name?: string | null;
}
export interface UserUpdateRequest {
  email?: string;
  role?: Role;
  first_name?: string | null;
  last_name?: string | null;
  is_active?: boolean;
}
export interface UserResponse {
  id: string;
  username: string;
  email: string;
  role: Role;
  first_name: string | null;
  last_name: string | null;
  is_active: boolean;
  requires_password_change: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface UserListParams {
  search?: string;
  role?: Role;
  is_active?: boolean;
  sort_by?: UserSortBy;
  order?: Order;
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
export interface AuditLogResponse {
  id: string;
  user_id: string | null;
  username: string | null;
  action_type: ActionType;
  entity_type: EntityType;
  entity_id: string | null;
  before_value: Record<string, unknown> | null;
  after_value: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}
export interface AuditLogListParams {
  user_id?: string;
  action_type?: ActionType;
  entity_type?: EntityType;
  entity_id?: string;
  start_date?: string;
  end_date?: string;
  sort_by?: AuditSortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface AuditLogListResponse {
  items: AuditLogResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStatsResponse {
  total_patients: number;
  patients_today: number;
  patients_this_week: number;
  patients_this_month: number;
  total_users: number;
  active_users: number;
}