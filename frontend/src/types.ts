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
export interface RegisterResponse {
  message: string;
  user_id: string;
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
  password: string;
}
export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
}
export interface RefreshTokenRequest {
  refresh_token: string;
}
export interface LogoutRequest {
  refresh_token?: string;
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
export const USER_STATUS_OPTIONS = ['active', 'inactive', 'pending', 'locked'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];
export const CREATE_USER_STATUS_OPTIONS = ['active', 'inactive', 'pending'] as const;
export type CreateUserStatus = typeof CREATE_USER_STATUS_OPTIONS[number];
export const UPDATE_STATUS_OPTIONS = ['active', 'inactive', 'locked'] as const;
export type UpdateStatusType = typeof UPDATE_STATUS_OPTIONS[number];
export interface CreateUserRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role_id: string;
  status?: CreateUserStatus;
}
export interface UpdateUserRequest {
  first_name?: string;
  last_name?: string;
  role_id?: string;
  avatar_url?: string | null;
}
export interface UpdateStatusRequest {
  status: UpdateStatusType;
}
export interface RoleBasic {
  id: string;
  name: string;
}
export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name?: string;
  avatar_url: string | null;
  status: UserStatus;
  email_verified: boolean;
  role?: RoleBasic;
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
  status?: string;
  role_id?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export const PERMISSION_ACTION_OPTIONS = ['create', 'read', 'update', 'delete', 'manage'] as const;
export type PermissionAction = typeof PERMISSION_ACTION_OPTIONS[number];
export interface PermissionResponse {
  id: string;
  resource: string;
  action: PermissionAction;
  name: string;
  description: string | null;
}
export interface PermissionListResponse {
  items: PermissionResponse[];
}
export interface PermissionListParams {
  resource?: string;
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
export interface RoleResponse {
  id: string;
  name: string;
  description: string | null;
  permissions: PermissionResponse[];
  user_count: number;
  is_system?: boolean;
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
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface SessionResponse {
  id: string;
  device_info: string;
  ip_address: string;
  location: string | null;
  created_at: string;
  last_active_at: string;
  expires_at?: string;
  is_current: boolean;
}
export interface SessionListResponse {
  items: SessionResponse[];
}