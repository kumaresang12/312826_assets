export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface LoginResponse {
  token: string;
  user: UserResponse;
  expires_at: string;
}

export interface CreatePatientRequest {
  first_name: string;
  last_name: string;
  middle_name?: string;
  date_of_birth: string;
  gender: 'male' | 'female' | 'other';
  phone: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
}

export interface UpdatePatientRequest {
  first_name?: string;
  last_name?: string;
  middle_name?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  status?: 'active' | 'inactive' | 'discharged';
  version?: number;
}

export interface PatientResponse {
  id: string;
  mrn: string;
  first_name: string;
  last_name: string;
  middle_name?: string;
  date_of_birth: string;
  gender: 'male' | 'female' | 'other';
  phone: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  status: 'active' | 'inactive' | 'discharged';
  created_at: string;
  updated_at: string;
  version: number;
}

export interface PatientListResponse {
  data: PatientResponse[];
  pagination: PaginationResponse;
}

export interface PatientListParams {
  search?: string;
  status?: 'active' | 'inactive' | 'discharged';
  sort_by?: 'first_name' | 'last_name' | 'date_of_birth' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface HistoryListResponse {
  data: AuditLogResponse[];
  pagination: PaginationResponse;
}

export interface AuditLogResponse {
  id: string;
  patient_id: string;
  action: 'created' | 'updated' | 'status_changed';
  field_changes: Record<string, unknown>;
  performed_by: string;
  performed_by_role?: 'admin' | 'doctor' | 'nurse' | 'receptionist';
  timestamp: string;
  ip_address?: string;
}

export interface CreateUserRequest {
  username: string;
  password: string;
  email: string;
  first_name: string;
  last_name: string;
  role: 'admin' | 'doctor' | 'nurse' | 'receptionist';
  department?: string;
}

export interface UpdateUserRequest {
  email?: string;
  first_name?: string;
  last_name?: string;
  role?: 'admin' | 'doctor' | 'nurse' | 'receptionist';
  department?: string;
  status?: 'active' | 'inactive';
}

export interface UserResponse {
  id: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: 'admin' | 'doctor' | 'nurse' | 'receptionist';
  department?: string;
  status: 'active' | 'inactive';
  last_login?: string;
  created_at: string;
  updated_at: string;
}

export interface UserListResponse {
  data: UserResponse[];
  pagination: PaginationResponse;
}

export interface UserListParams {
  role?: 'admin' | 'doctor' | 'nurse' | 'receptionist';
  status?: 'active' | 'inactive';
  page?: number;
  page_size?: number;
}

export interface PaginationResponse {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = typeof GENDER_OPTIONS[number];

export const PATIENT_STATUS_OPTIONS = ['active', 'inactive', 'discharged'] as const;
export type PatientStatus = typeof PATIENT_STATUS_OPTIONS[number];

export const USER_ROLE_OPTIONS = ['admin', 'doctor', 'nurse', 'receptionist'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];

export const USER_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];

export const SORT_BY_OPTIONS = ['first_name', 'last_name', 'date_of_birth', 'created_at'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export const ACTION_OPTIONS = ['created', 'updated', 'status_changed'] as const;
export type Action = typeof ACTION_OPTIONS[number];