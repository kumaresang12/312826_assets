export const USER_STATUS_OPTIONS = ['active', 'inactive', 'pending', 'suspended'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];
export const AUDIT_ACTION_OPTIONS = ['login', 'logout', 'register', 'password_change', 'password_reset', 'email_verify', 'profile_update', 'role_change', 'session_revoke'] as const;
export type AuditAction = typeof AUDIT_ACTION_OPTIONS[number];
export const AUDIT_STATUS_OPTIONS = ['success', 'failure'] as const;
export type AuditStatus = typeof AUDIT_STATUS_OPTIONS[number];
export const PERMISSION_ACTION_OPTIONS = ['create', 'read', 'update', 'delete', 'manage'] as const;
export type PermissionAction = typeof PERMISSION_ACTION_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface MessageResponse {
  message: string;
}
export interface LoginRequest {
  email: string;
  password: string;
  remember_me?: boolean;
}
export interface RegisterRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
}
export interface VerifyEmailRequest {
  token: string;
}
export interface ResendVerificationRequest {
  email: string;
}
export interface ForgotPasswordRequest {
  email: string;
}
export interface ResetPasswordRequest {
  token: string;
  new_password: string;
}
export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
}
export interface RefreshTokenRequest {
  refresh_token: string;
}
export interface LogoutRequest {
  refresh_token: string;
}
export interface AuthTokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}
export interface CreateUserRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role_id: string;
  status?: UserStatus;
}
export interface UpdateUserRequest {
  email?: string;
  first_name?: string;
  last_name?: string;
  role_id?: string;
  status?: UserStatus;
}
export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  status: UserStatus;
  email_verified: boolean;
  role_id: string | null;
  role_name: string | null;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface UserDetailResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  status: UserStatus;
  email_verified: boolean;
  role: RoleResponse | null;
  permissions: string[];
  last_login_at: string | null;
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
  status?: UserStatus;
  role_id?: string;
  email_verified?: boolean;
  sort_by?: 'created_at' | 'email' | 'first_name' | 'last_name' | 'last_login_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface CreateRoleRequest {
  name: string;
  description?: string | null;
  permission_ids: string[];
  is_active?: boolean;
}
export interface UpdateRoleRequest {
  name?: string;
  description?: string | null;
  permission_ids?: string[];
  is_active?: boolean;
}
export interface RoleResponse {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  user_count?: number;
  created_at: string;
  updated_at: string;
}
export interface RoleDetailResponse {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  permissions: PermissionResponse[];
  user_count?: number;
  created_at: string;
  updated_at: string;
}
export interface RoleListResponse {
  items: RoleResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface RoleListParams {
  search?: string;
  is_active?: boolean;
  sort_by?: 'name' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PermissionResponse {
  id: string;
  name: string;
  description: string | null;
  resource: string;
  action: PermissionAction;
}
export interface PermissionListResponse {
  items: PermissionResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface PermissionListParams {
  resource?: string;
  page?: number;
  page_size?: number;
}
export interface SessionResponse {
  id: string;
  user_id: string;
  ip_address: string;
  user_agent: string;
  is_active: boolean;
  last_activity_at: string | null;
  created_at: string;
  expires_at: string;
}
export interface SessionListResponse {
  items: SessionResponse[];
}
export interface AuditLogResponse {
  id: string;
  user_id: string | null;
  user_email: string | null;
  action: AuditAction;
  status: AuditStatus;
  ip_address: string;
  user_agent: string | null;
  details: Record<string, unknown> | null;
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
  action?: AuditAction;
  status?: AuditStatus;
  from_date?: string;
  to_date?: string;
  sort_by?: 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface HealthResponse {
  status: string;
  timestamp: string;
}