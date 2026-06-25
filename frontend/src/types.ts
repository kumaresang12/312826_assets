export const ROLE_OPTIONS = ['admin', 'manager', 'user', 'viewer'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const STATUS_OPTIONS = ['active', 'inactive', 'pending'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const ACTION_TYPE_OPTIONS = ['login', 'logout', 'create', 'update', 'delete', 'view', 'export'] as const;
export type ActionType = typeof ACTION_TYPE_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['user', 'setting', 'report'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export const CATEGORY_OPTIONS = ['general', 'security', 'notifications', 'appearance'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];
export const VALUE_TYPE_OPTIONS = ['string', 'boolean', 'number', 'json'] as const;
export type ValueType = typeof VALUE_TYPE_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface UserCreateRequest {
  email: string;
  name: string;
  role: Role;
  department?: string;
  phone?: string;
  avatar_url?: string;
}
export interface UserUpdateRequest {
  name?: string;
  role?: Role;
  status?: Status;
  department?: string;
  phone?: string;
  avatar_url?: string;
}
export interface UserResponse {
  id: string;
  email: string;
  name: string;
  role: Role;
  status: Status;
  department: string | null;
  phone: string | null;
  avatar_url: string | null;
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
  role?: Role;
  status?: Status;
  department?: string;
  sort_by?: 'name' | 'email' | 'created_at' | 'last_login_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DashboardStatsResponse {
  total_users: number;
  active_users: number;
  pending_users: number;
  users_by_role: {
    admin: number;
    manager: number;
    user: number;
    viewer: number;
  };
  recent_logins_count: number;
  new_users_this_week: number;
}
export interface ActivityResponse {
  id: string;
  user_id: string;
  user_name: string;
  action_type: ActionType;
  entity_type: EntityType;
  entity_id: string | null;
  description: string;
  ip_address: string | null;
  created_at: string;
}
export interface ActivityListResponse {
  items: ActivityResponse[];
}
export interface ActivityLogListResponse {
  items: ActivityResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ActivityLogListParams {
  user_id?: string;
  action_type?: ActionType;
  entity_type?: EntityType;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}
export interface SettingUpdateRequest {
  value: string;
}
export interface SettingResponse {
  id: string;
  key: string;
  value: string;
  category: Category;
  label: string;
  description: string | null;
  value_type: ValueType;
  is_sensitive: boolean;
  updated_at: string;
}
export interface SettingListResponse {
  items: SettingResponse[];
}
export interface SettingListParams {
  category?: Category;
}