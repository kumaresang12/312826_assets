export const STATUS_OPTIONS = ['active', 'inactive', 'pending'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const ACTION_OPTIONS = ['create', 'read', 'update', 'delete', 'manage'] as const;
export type Action = typeof ACTION_OPTIONS[number];
export const SORT_BY_OPTIONS = ['created_at', 'email', 'first_name', 'last_login_at'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}
export interface MessageResponse {
  message: string;
}
export interface LoginRequest {
  email: string;
  password: string;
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
export interface RefreshTokenRequest {
  refresh_token: string;
}
export interface LogoutRequest {
  refresh_token: string;
}
export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
}
export interface AuthTokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}
export interface UpdateProfileRequest {
  first_name?: string;
  last_name?: string;
  avatar_url?: string | null;
}
export interface CreateUserRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role_id: string;
  status?: Status;
}
export interface UpdateUserRequest {
  first_name?: string;
  last_name?: string;
  role_id?: string;
  status?: Status;
}
export interface UserResponse {
  id?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  status?: Status;
  email_verified?: boolean;
  role_id?: string;
  created_at?: string;
  updated_at?: string;
}
export interface PermissionResponse {
  id?: string;
  code?: string;
  name?: string;
  description?: string | null;
  resource?: string;
  action?: Action;
}
export interface RoleResponse {
  id?: string;
  name?: string;
  description?: string | null;
  is_system?: boolean;
  permissions?: PermissionResponse[];
  user_count?: number;
  created_at?: string;
  updated_at?: string;
}
export interface UserProfileResponse {
  id?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  avatar_url?: string | null;
  status?: Status;
  email_verified?: boolean;
  role?: RoleResponse;
  permissions?: string[];
  last_login_at?: string | null;
  created_at?: string;
  updated_at?: string;
}
export interface UserListResponse {
  items?: UserResponse[];
  total?: number;
  page?: number;
  page_size?: number;
  total_pages?: number;
}
export interface CreateRoleRequest {
  name: string;
  description?: string | null;
  permission_ids: string[];
}
export interface UpdateRoleRequest {
  name?: string;
  description?: string | null;
  permission_ids?: string[];
}
export interface RoleListResponse {
  items?: RoleResponse[];
  total?: number;
  page?: number;
  page_size?: number;
  total_pages?: number;
}
export interface PermissionListResponse {
  items?: PermissionResponse[];
}
export interface SessionResponse {
  id?: string;
  device_info?: string | null;
  ip_address?: string | null;
  user_agent?: string | null;
  is_current?: boolean;
  last_activity_at?: string;
  created_at?: string;
}
export interface SessionListResponse {
  items?: SessionResponse[];
}
export interface HealthResponse {
  status?: string;
  timestamp?: string;
}
export interface UserListParams {
  search?: string;
  status?: Status;
  role_id?: string;
  sort_by?: SortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface RoleListParams {
  search?: string;
  page?: number;
  page_size?: number;
}
export interface PermissionListParams {
  resource?: string;
}