export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}
export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  status: UserStatus;
  avatar_url: string | null;
  department: string | null;
  created_at: string;
  updated_at: string;
}
export interface UserCreate {
  email: string;
  full_name: string;
  role: UserRole;
  password: string;
  status?: UserStatus;
  department?: string | null;
}
export interface UserUpdate {
  full_name?: string;
  role?: UserRole;
  status?: UserStatus;
  department?: string | null;
}
export interface UserListResponse {
  items: User[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface UserListParams {
  role?: UserRole;
  status?: UserStatus;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface LoginResponse {
  user: User;
  token: string;
  expires_at: string;
}
export interface LoginRequest {
  email: string;
  password: string;
}
export interface DashboardMetrics {
  total_requests: number;
  open_requests: number;
  resolved_requests: number;
  avg_resolution_time_hours: number;
  status_distribution: { status: string; count: number }[];
  requests_trend: { date: string; count: number }[];
}
export interface RequestSummary {
  id: string;
  ticket_id: string;
  title: string;
  status: RequestStatus;
  priority: Priority;
  created_at: string;
}
export interface Request {
  id: string;
  ticket_id: string;
  title: string;
  description: string;
  category: Category;
  sub_category: string | null;
  priority: Priority;
  status: RequestStatus;
  requester_id: string;
  requester_name: string;
  assignee_id: string | null;
  assignee_name: string | null;
  due_date: string | null;
  sla_status: SlaStatus;
  created_at: string;
  updated_at: string;
}
export interface RequestDetail {
  id: string;
  ticket_id: string;
  title: string;
  description: string;
  category: Category;
  sub_category: string | null;
  priority: Priority;
  status: RequestStatus;
  requester: User;
  assignee: User | null;
  due_date: string | null;
  sla_status: SlaStatus;
  sla_progress_percent: number;
  attachments: Attachment[];
  created_at: string;
  updated_at: string;
}
export interface RequestCreate {
  title: string;
  description: string;
  category: Category;
  sub_category?: string | null;
  priority: Priority;
  requester_id: string;
  assignee_id?: string | null;
  due_date?: string | null;
}
export interface RequestUpdate {
  title?: string;
  description?: string;
  category?: Category;
  sub_category?: string | null;
  priority?: Priority;
  status?: RequestStatus;
  assignee_id?: string | null;
  due_date?: string | null;
}
export interface RequestListResponse {
  items: Request[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface RequestListParams {
  search?: string;
  status?: string[];
  priority?: string[];
  category?: string[];
  assignee_id?: string;
  requester_id?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'due_date' | 'priority' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface BulkUpdateRequest {
  request_ids: string[];
  status?: RequestStatus | null;
  priority?: Priority | null;
  assignee_id?: string | null;
}
export interface Comment {
  id: string;
  request_id: string;
  author_id: string;
  author_name: string;
  content: string;
  type: CommentType;
  created_at: string;
}
export interface CommentCreate {
  content: string;
  author_id: string;
  type: CommentType;
}
export interface ActivityLog {
  id: string;
  request_id: string;
  user_id: string;
  user_name: string;
  action: string;
  old_value: string | null;
  new_value: string | null;
  created_at: string;
}
export interface Attachment {
  id: string;
  request_id: string;
  file_name: string;
  file_size: number;
  file_type: string;
  download_url: string;
  uploaded_by_id: string;
  uploaded_by_name: string;
  created_at: string;
}
export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  sub_categories: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface CategoryCreate {
  name: string;
  slug: string;
  sub_categories?: string[];
  is_active?: boolean;
}
export interface CategoryUpdate {
  name?: string;
  sub_categories?: string[];
  is_active?: boolean;
}
export interface ReportsSummary {
  total_requests: number;
  resolved_requests: number;
  avg_resolution_time_hours: number;
  sla_compliance_rate: number;
  volume_by_week: { week: string; count: number }[];
  category_breakdown: { category: string; count: number }[];
}
export interface AgentPerformance {
  agent_id: string;
  agent_name: string;
  assigned_count: number;
  resolved_count: number;
  avg_resolution_time_hours: number;
  sla_compliance_rate: number;
  customer_rating: number | null;
}
export interface Settings {
  id: string;
  company_name: string;
  support_email: string;
  company_logo_url: string | null;
  timezone: string;
  business_hours_start: string;
  business_hours_end: string;
  sla_high_response_hours: number;
  sla_high_resolution_hours: number;
  sla_medium_response_hours: number;
  sla_medium_resolution_hours: number;
  sla_low_response_hours: number;
  sla_low_resolution_hours: number;
  updated_at: string;
}
export interface SettingsUpdate {
  company_name?: string;
  support_email?: string;
  company_logo_url?: string | null;
  timezone?: string;
  business_hours_start?: string;
  business_hours_end?: string;
  sla_high_response_hours?: number;
  sla_high_resolution_hours?: number;
  sla_medium_response_hours?: number;
  sla_medium_resolution_hours?: number;
  sla_low_response_hours?: number;
  sla_low_resolution_hours?: number;
}
export const USER_ROLE_OPTIONS = ['employee', 'agent', 'admin'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];
export const USER_STATUS_OPTIONS = ['active', 'inactive', 'on_leave'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];
export const REQUEST_STATUS_OPTIONS = ['open', 'in_progress', 'pending', 'resolved', 'closed'] as const;
export type RequestStatus = typeof REQUEST_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['high', 'medium', 'low'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const CATEGORY_OPTIONS = ['it_support', 'hardware', 'software', 'hr'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];
export const SLA_STATUS_OPTIONS = ['on_track', 'at_risk', 'breached'] as const;
export type SlaStatus = typeof SLA_STATUS_OPTIONS[number];
export const COMMENT_TYPE_OPTIONS = ['public', 'internal'] as const;
export type CommentType = typeof COMMENT_TYPE_OPTIONS[number];
export const DATE_RANGE_OPTIONS = ['7d', '30d', '90d', 'custom'] as const;
export type DateRange = typeof DATE_RANGE_OPTIONS[number];