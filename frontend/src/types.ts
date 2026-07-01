export const ROLE_OPTIONS = ['admin', 'manager', 'user'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const STATUS_OPTIONS = ['active', 'inactive', 'pending'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const ACTION_OPTIONS = ['user_created', 'user_updated', 'user_deleted', 'user_login', 'settings_changed'] as const;
export type Action = typeof ACTION_OPTIONS[number];
export const THEME_OPTIONS = ['light', 'dark', 'system'] as const;
export type Theme = typeof THEME_OPTIONS[number];
export const LANGUAGE_OPTIONS = ['en', 'es', 'fr', 'de'] as const;
export type Language = typeof LANGUAGE_OPTIONS[number];
export const DATE_FORMAT_OPTIONS = ['MM/DD/YYYY', 'DD/MM/YYYY', 'YYYY-MM-DD'] as const;
export type DateFormat = typeof DATE_FORMAT_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface LoginRequest {
  email: string;
  password: string;
}
export interface LoginResponse {
  user: UserResponse;
  token: string;
  expires_at: string;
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
  sort_by?: 'name' | 'email' | 'role' | 'status' | 'created_at';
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
  };
  new_users_this_month: number;
  active_sessions: number;
}
export interface ActivityResponse {
  id: string;
  action: Action;
  description: string;
  user_id: string | null;
  user_name: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}
export interface ActivitiesListResponse {
  items: ActivityResponse[];
}
export interface SettingsResponse {
  id: string;
  theme: Theme;
  language: Language;
  timezone: string;
  date_format: DateFormat;
  sidebar_collapsed: boolean;
  updated_at: string;
}
export interface SettingsUpdateRequest {
  theme?: Theme;
  language?: Language;
  timezone?: string;
  date_format?: DateFormat;
  sidebar_collapsed?: boolean;
}
export interface NotificationPreferencesResponse {
  id: string;
  email_notifications: boolean;
  push_notifications: boolean;
  user_activity_alerts: boolean;
  security_alerts: boolean;
  weekly_digest: boolean;
  updated_at: string;
}
export interface NotificationPreferencesUpdateRequest {
  email_notifications?: boolean;
  push_notifications?: boolean;
  user_activity_alerts?: boolean;
  security_alerts?: boolean;
  weekly_digest?: boolean;
}