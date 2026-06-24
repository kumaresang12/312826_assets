export const DEPARTMENT_OPTIONS = ['Retail', 'HR', 'Logistics', 'Finance', 'IT', 'Marketing', 'Operations'] as const;
export type Department = typeof DEPARTMENT_OPTIONS[number];
export const STATUS_OPTIONS = ['active', 'inactive', 'pending'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const ACTION_OPTIONS = ['profile_created', 'profile_updated', 'login', 'logout', 'email_verified', 'photo_uploaded'] as const;
export type Action = typeof ACTION_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface StudentRegistrationRequest {
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  employee_id: string;
  department: Department;
  password: string;
  manager_email: string | null;
  start_date: string | null;
  terms_accepted: boolean;
  privacy_accepted: boolean;
}
export interface RegistrationResponse {
  id: string;
  email: string;
  message: string;
  otp_expires_at: string;
}
export interface EmailVerificationRequest {
  email: string;
  otp: string;
}
export interface EmailVerificationResponse {
  message: string;
  email_verified: boolean;
  status: Status;
}
export interface ResendOtpRequest {
  email: string;
}
export interface ResendOtpResponse {
  message: string;
  otp_expires_at: string;
}
export interface LoginRequest {
  email: string;
  password: string;
}
export interface LoginResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  student: StudentResponse;
}
export interface StudentResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  employee_id: string;
  department: Department;
  profile_photo_url: string | null;
  bio: string | null;
  manager_email: string | null;
  start_date: string | null;
  status: Status;
  terms_accepted: boolean;
  privacy_accepted: boolean;
  email_verified: boolean;
  created_at: string;
  updated_at: string;
  last_login: string | null;
}
export interface StudentUpdateRequest {
  first_name?: string;
  last_name?: string;
  phone?: string;
  manager_email?: string | null;
  bio?: string | null;
  start_date?: string | null;
}
export interface DepartmentResponse {
  id: string;
  name: string;
  code: string;
  description: string | null;
}
export interface DepartmentsListResponse {
  departments: DepartmentResponse[];
}
export interface AuditLogResponse {
  id: string;
  student_id: string;
  action: Action;
  entity_type: string;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  timestamp: string;
}
export interface AuditLogListResponse {
  items: AuditLogResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AuditLogListParams {
  student_id?: string;
  action?: Action;
  page?: number;
  page_size?: number;
}