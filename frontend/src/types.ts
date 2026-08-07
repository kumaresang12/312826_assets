export const STATUS_OPTIONS = ['new', 'in_progress', 'pending', 'resolved', 'closed'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const SLA_STATUS_OPTIONS = ['on_track', 'at_risk', 'breached'] as const;
export type SlaStatus = typeof SLA_STATUS_OPTIONS[number];
export const ROLE_OPTIONS = ['employee', 'agent', 'admin'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const NOTIFICATION_FREQUENCY_OPTIONS = ['immediate', 'hourly', 'daily'] as const;
export type NotificationFrequency = typeof NOTIFICATION_FREQUENCY_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}
export interface LoginRequest {
  email: string;
  password: string;
  role: Role;
  remember_me?: boolean;
}
export interface LoginResponse {
  user: UserResponse;
  token: string;
}
export interface DashboardStats {
  total_requests: number;
  open_requests: number;
  resolved_requests: number;
  avg_resolution_hours: number;
  total_trend: number;
  open_trend: number;
  resolved_trend: number;
  avg_resolution_trend: number;
  status_distribution: Array<{ status: string; count: number }>;
  weekly_trends: Array<{ week: string; created: number; resolved: number }>;
  recent_requests: RequestResponse[];
}
export interface RequestCreate {
  title: string;
  category_id: string;
  sub_category?: string | null;
  priority: Priority;
  description: string;
  due_date?: string | null;
  assignee_id?: string | null;
  requester_id: string;
}
export interface RequestUpdate {
  title?: string;
  category_id?: string;
  sub_category?: string | null;
  priority?: Priority;
  description?: string;
  status?: Status;
  due_date?: string | null;
  assignee_id?: string | null;
}
export interface RequestResponse {
  id: string;
  ticket_id: string;
  title: string;
  category_id: string;
  category_name: string;
  sub_category: string | null;
  priority: Priority;
  status: Status;
  description: string;
  due_date: string | null;
  requester_id: string;
  requester_name: string;
  assignee_id: string | null;
  assignee_name: string | null;
  sla_status: SlaStatus;
  created_at: string;
  updated_at: string;
}
export interface RequestDetailResponse extends RequestResponse {
  comments: CommentResponse[];
  activity_log: ActivityLogEntry[];
}
export interface RequestListResponse {
  items: RequestResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface RequestListParams {
  search?: string;
  status?: string;
  priority?: string;
  category_id?: string;
  assignee_id?: string;
  created_from?: string;
  created_to?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface BulkUpdateRequest {
  request_ids: string[];
  status?: Status | null;
  assignee_id?: string | null;
}
export interface CommentCreate {
  content: string;
  is_internal?: boolean;
  author_id: string;
}
export interface CommentUpdate {
  content: string;
}
export interface CommentResponse {
  id: string;
  request_id: string;
  content: string;
  is_internal: boolean;
  author_id: string;
  author_name: string;
  can_edit: boolean;
  created_at: string;
  updated_at: string;
}
export interface ActivityLogEntry {
  id: string;
  action: string;
  field_changed: string | null;
  old_value: string | null;
  new_value: string | null;
  user_id: string;
  user_name: string;
  created_at: string;
}
export interface CategoryCreate {
  name: string;
  sub_categories?: string[];
  sort_order?: number;
}
export interface CategoryUpdate {
  name?: string;
  sub_categories?: string[];
  sort_order?: number;
}
export interface CategoryResponse {
  id: string;
  name: string;
  sub_categories: string[];
  sort_order: number;
  created_at: string;
  updated_at: string;
}
export interface UserCreate {
  email: string;
  name: string;
  role: Role;
  password?: string;
}
export interface UserUpdate {
  name?: string;
  role?: Role;
  is_active?: boolean;
}
export interface UserResponse {
  id: string;
  email: string;
  name: string;
  role: Role;
  is_active: boolean;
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
  role?: string;
  is_active?: boolean;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface SlaRuleCreate {
  priority: Priority;
  first_response_hours: number;
  resolution_hours: number;
}
export interface SlaRuleUpdate {
  first_response_hours?: number;
  resolution_hours?: number;
}
export interface SlaRuleResponse {
  id: string;
  priority: Priority;
  first_response_hours: number;
  resolution_hours: number;
  created_at: string;
  updated_at: string;
}
export interface SettingsResponse {
  id: string;
  company_name: string;
  timezone: string;
  business_hours_start: string;
  business_hours_end: string;
  email_notifications_enabled: boolean;
  in_app_notifications_enabled: boolean;
  notification_frequency: NotificationFrequency;
  quiet_hours_start: string | null;
  quiet_hours_end: string | null;
  updated_at: string;
}
export interface SettingsUpdate {
  company_name?: string;
  timezone?: string;
  business_hours_start?: string;
  business_hours_end?: string;
  email_notifications_enabled?: boolean;
  in_app_notifications_enabled?: boolean;
  notification_frequency?: NotificationFrequency;
  quiet_hours_start?: string | null;
  quiet_hours_end?: string | null;
}