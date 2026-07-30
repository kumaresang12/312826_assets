export const GENDER_OPTIONS = ['Male', 'Female', 'Other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const STATUS_OPTIONS = ['active', 'inactive'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const ROLE_OPTIONS = ['admin', 'registration_staff'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['patient', 'user'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export const ACTION_OPTIONS = ['create', 'update', 'delete'] as const;
export type Action = typeof ACTION_OPTIONS[number];
export interface LoginRequest {
  email: string;
  password: string;
}
export interface LoginResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: UserResponse;
}
export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
}
export interface PatientCreateRequest {
  first_name: string;
  middle_name?: string | null;
  last_name: string;
  preferred_name?: string | null;
  date_of_birth: string;
  gender: Gender;
  mobile_phone: string;
  email?: string | null;
  alternate_phone?: string | null;
  address_line1: string;
  address_line2?: string | null;
  city: string;
  state: string;
  postal_code: string;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  emergency_contact_relationship?: string | null;
  force_create?: boolean;
}
export interface PatientUpdateRequest {
  first_name?: string;
  middle_name?: string | null;
  last_name?: string;
  preferred_name?: string | null;
  date_of_birth?: string;
  gender?: Gender;
  mobile_phone?: string;
  email?: string | null;
  alternate_phone?: string | null;
  address_line1?: string;
  address_line2?: string | null;
  city?: string;
  state?: string;
  postal_code?: string;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  emergency_contact_relationship?: string | null;
  status?: Status;
}
export interface PatientResponse {
  id: string;
  patient_id: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  preferred_name: string | null;
  date_of_birth: string;
  age: number;
  gender: Gender;
  mobile_phone: string;
  email: string | null;
  alternate_phone: string | null;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state: string;
  postal_code: string;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  emergency_contact_relationship: string | null;
  status: Status;
  registered_by_id: string;
  registered_by_name: string;
  created_at: string;
  updated_at: string;
}
export interface PatientListParams {
  search?: string;
  gender?: Gender;
  city?: string;
  state?: string;
  status?: Status;
  sort_by?: 'created_at' | 'last_name' | 'first_name' | 'date_of_birth';
  order?: 'asc' | 'desc';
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
  mobile_phone: string;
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
  full_name: string;
  role: Role;
}
export interface UserUpdateRequest {
  email?: string;
  full_name?: string;
  role?: Role;
  status?: Status;
}
export interface UserResponse {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  status: Status;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface UserListParams {
  search?: string;
  role?: Role;
  status?: Status;
  sort_by?: 'created_at' | 'full_name' | 'email';
  order?: 'asc' | 'desc';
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
  entity_type: EntityType;
  entity_id: string;
  action: Action;
  changes: Record<string, unknown>;
  user_id: string;
  user_name: string;
  ip_address: string;
  created_at: string;
}
export interface AuditLogListParams {
  entity_type?: EntityType;
  action?: Action;
  user_id?: string;
  entity_id?: string;
  from_date?: string;
  to_date?: string;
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
  total_pages: number;
}
export interface DashboardStatsResponse {
  total_patients: number;
  patients_today: number;
  patients_this_week: number;
  patients_this_month: number;
  active_users: number;
  recent_registrations: PatientResponse[];
}