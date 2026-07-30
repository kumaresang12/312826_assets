export const GENDER_OPTIONS = ['male', 'female', 'other', 'prefer_not_to_say'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const ROLE_OPTIONS = ['admin', 'registration_staff'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const ACTION_OPTIONS = ['CREATE', 'UPDATE', 'DELETE', 'VIEW', 'LOGIN', 'LOGOUT'] as const;
export type Action = typeof ACTION_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['patient', 'user', 'session'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export const SORT_BY_PATIENT_OPTIONS = ['last_name', 'first_name', 'date_of_birth', 'created_at', 'patient_number'] as const;
export type SortByPatient = typeof SORT_BY_PATIENT_OPTIONS[number];
export const SORT_BY_USER_OPTIONS = ['last_name', 'first_name', 'email', 'created_at'] as const;
export type SortByUser = typeof SORT_BY_USER_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}
export interface LoginRequest {
  email: string;
  password: string;
}
export interface LoginResponse {
  token?: string;
  user?: UserResponse;
  must_change_password?: boolean;
}
export interface ChangePasswordRequest {
  current_password: string;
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
  address_line_1?: string | null;
  address_line_2?: string | null;
  city?: string | null;
  state_province?: string | null;
  postal_code?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  emergency_contact_relationship?: string | null;
  force_create?: boolean;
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
  address_line_1?: string | null;
  address_line_2?: string | null;
  city?: string | null;
  state_province?: string | null;
  postal_code?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  emergency_contact_relationship?: string | null;
}
export interface PatientResponse {
  id: string;
  patient_number: string;
  first_name: string;
  last_name: string;
  middle_name?: string | null;
  preferred_name?: string | null;
  date_of_birth: string;
  gender: Gender;
  mobile_phone: string;
  email?: string | null;
  alternate_phone?: string | null;
  address_line_1?: string | null;
  address_line_2?: string | null;
  city?: string | null;
  state_province?: string | null;
  postal_code?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  emergency_contact_relationship?: string | null;
  is_active: boolean;
  created_by?: string | null;
  updated_by?: string | null;
  created_at: string;
  updated_at: string;
}
export interface PatientListResponse {
  items: PatientResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface PatientListParams {
  search?: string;
  gender?: Gender;
  is_active?: boolean;
  sort_by?: SortByPatient;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface DuplicateCheckRequest {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  mobile_phone?: string | null;
}
export interface PotentialDuplicate {
  patient: PatientResponse;
  match_score: number;
}
export interface DuplicateCheckResponse {
  has_potential_duplicates: boolean;
  potential_duplicates: PotentialDuplicate[];
}
export interface UserCreateRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role: Role;
}
export interface UserUpdateRequest {
  email?: string;
  first_name?: string;
  last_name?: string;
  role?: Role;
  is_active?: boolean;
  must_change_password?: boolean;
}
export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: Role;
  is_active: boolean;
  must_change_password: boolean;
  created_at: string;
  updated_at: string;
}
export interface UserListResponse {
  items: UserResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface UserListParams {
  search?: string;
  role?: Role;
  is_active?: boolean;
  sort_by?: SortByUser;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface AuditLogResponse {
  id: string;
  user_id?: string | null;
  user_email?: string | null;
  user_name?: string | null;
  action: Action;
  entity_type: EntityType;
  entity_id?: string | null;
  before_value?: Record<string, unknown> | null;
  after_value?: Record<string, unknown> | null;
  ip_address?: string | null;
  user_agent?: string | null;
  created_at: string;
}
export interface AuditLogListResponse {
  items: AuditLogResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AuditLogListParams {
  user_id?: string;
  action?: Action;
  entity_type?: EntityType;
  entity_id?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at';
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface DashboardStatsResponse {
  total_patients: number;
  patients_registered_today: number;
  patients_registered_this_week: number;
  patients_registered_this_month: number;
  total_active_users: number;
  recent_registrations: PatientResponse[];
}