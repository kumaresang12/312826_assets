export const ROLE_OPTIONS = ['admin', 'manager', 'user', 'viewer'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const STATUS_OPTIONS = ['active', 'inactive', 'suspended'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const CATEGORY_OPTIONS = ['general', 'security', 'notification', 'integration'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];
export const ACTION_OPTIONS = ['create', 'read', 'update', 'delete', 'login', 'logout'] as const;
export type Action = typeof ACTION_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['user', 'configuration', 'system'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: Status;
  department: string | null;
  phone: string | null;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface UserCreateRequest {
  name: string;
  email: string;
  role: Role;
  department?: string | null;
  phone?: string | null;
}
export interface UserUpdateRequest {
  name?: string;
  role?: Role;
  status?: Status;
  department?: string | null;
  phone?: string | null;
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
  sort_by?: 'name' | 'email' | 'created_at' | 'last_login_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ConfigurationResponse {
  id: string;
  key: string;
  value: string;
  category: Category;
  description: string | null;
  is_sensitive: boolean;
  created_at: string;
  updated_at: string;
}
export interface ConfigurationCreateRequest {
  key: string;
  value: string;
  category: Category;
  description?: string | null;
  is_sensitive?: boolean;
}
export interface ConfigurationUpdateRequest {
  value?: string;
  description?: string | null;
  is_sensitive?: boolean;
}
export interface ConfigurationListResponse {
  items: ConfigurationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ConfigurationListParams {
  category?: Category;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface AuditLogResponse {
  id: string;
  user_id: string | null;
  user_name: string | null;
  action: Action;
  entity_type: EntityType;
  entity_id: string | null;
  description: string;
  ip_address: string | null;
  user_agent: string | null;
  changes: Record<string, unknown> | null;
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
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'action' | 'entity_type';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DashboardStatsResponse {
  total_users: number;
  active_users: number;
  inactive_users: number;
  suspended_users: number;
  total_configurations: number;
  recent_logins_today: number;
  audit_logs_today: number;
}