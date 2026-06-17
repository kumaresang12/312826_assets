export const STATUS_OPTIONS = ['active', 'inactive', 'pending'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const ROLE_OPTIONS = ['admin', 'manager', 'user'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const THEME_OPTIONS = ['light', 'dark', 'system'] as const;
export type Theme = typeof THEME_OPTIONS[number];
export const DATE_FORMAT_OPTIONS = ['MM/DD/YYYY', 'DD/MM/YYYY', 'YYYY-MM-DD'] as const;
export type DateFormat = typeof DATE_FORMAT_OPTIONS[number];
export const SORT_BY_OPTIONS = ['name', 'email', 'created_at', 'last_login'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface DashboardStatsResponse {
  total_users: number;
  active_users: number;
  inactive_users: number;
  pending_users: number;
  users_by_role: {
    admin: number;
    manager: number;
    user: number;
  };
  recent_signups: number;
  last_updated: string;
}
export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  avatar_url: string | null;
  role: Role;
  status: Status;
  department: string | null;
  phone: string | null;
  last_login: string | null;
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
export interface UserCreateRequest {
  email: string;
  first_name: string;
  last_name: string;
  avatar_url?: string | null;
  role: Role;
  status?: Status;
  department?: string | null;
  phone?: string | null;
}
export interface UserUpdateRequest {
  first_name?: string;
  last_name?: string;
  avatar_url?: string | null;
  role?: Role;
  status?: Status;
  department?: string | null;
  phone?: string | null;
}
export interface ProfileResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  avatar_url: string | null;
  role: Role;
  department: string | null;
  phone: string | null;
  bio: string | null;
  timezone: string;
  created_at: string;
  updated_at: string;
}
export interface ProfileUpdateRequest {
  first_name?: string;
  last_name?: string;
  avatar_url?: string | null;
  department?: string | null;
  phone?: string | null;
  bio?: string | null;
  timezone?: string;
}
export interface SettingsResponse {
  id: string;
  user_id: string;
  theme: Theme;
  language: string;
  notifications_enabled: boolean;
  email_notifications: boolean;
  desktop_notifications: boolean;
  items_per_page: number;
  date_format: DateFormat;
  created_at: string;
  updated_at: string;
}
export interface SettingsUpdateRequest {
  theme?: Theme;
  language?: string;
  notifications_enabled?: boolean;
  email_notifications?: boolean;
  desktop_notifications?: boolean;
  items_per_page?: number;
  date_format?: DateFormat;
}
export interface LoginRequest {
  email: string;
  password: string;
}
export interface LoginResponse {
  user: ProfileResponse;
  message: string;
}
export interface UserListParams {
  search?: string;
  status?: Status;
  role?: Role;
  sort_by?: SortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}