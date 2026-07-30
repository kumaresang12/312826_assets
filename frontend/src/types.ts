// Enums as string literal unions
export type UserRole = "employee" | "agent" | "admin";
export type UserStatus = "active" | "inactive" | "invited";
export type RequestStatus = "new" | "in_progress" | "pending" | "resolved" | "closed" | "cancelled";
export type RequestPriority = "low" | "medium" | "high" | "critical";
export type CommentType = "public" | "internal";
export type SLAStatus = "on_track" | "at_risk" | "breached" | "met";

// User interfaces
export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  department: string | null;
  status: UserStatus;
  avatar_url: string | null;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserWithStats extends User {
  assigned_count: number;
  resolved_count: number;
}

export interface UserCreate {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  department?: string | null;
}

export interface UserUpdate {
  email?: string;
  first_name?: string;
  last_name?: string;
  role?: UserRole;
  department?: string | null;
  status?: UserStatus;
  avatar_url?: string | null;
}

// Auth interfaces
export interface LoginRequest {
  email: string;
  password: string;
  role: UserRole;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: User;
}

// Category interfaces
export interface Category {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  parent_id: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CategoryWithChildren extends Category {
  children: CategoryWithChildren[];
}

export interface CategoryCreate {
  name: string;
  description?: string | null;
  icon?: string | null;
  parent_id?: string | null;
  display_order?: number;
  is_active?: boolean;
}

export interface CategoryUpdate {
  name?: string;
  description?: string | null;
  icon?: string | null;
  display_order?: number;
  is_active?: boolean;
}

// SLA Rule interfaces
export interface SLARule {
  id: string;
  name: string;
  priority: RequestPriority;
  category_id: string | null;
  first_response_hours: number;
  resolution_hours: number;
  business_hours_only: boolean;
  escalation_enabled: boolean;
  escalation_after_hours: number | null;
  escalate_to_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SLARuleCreate {
  name: string;
  priority: RequestPriority;
  category_id?: string | null;
  first_response_hours: number;
  resolution_hours: number;
  business_hours_only?: boolean;
  escalation_enabled?: boolean;
  escalation_after_hours?: number | null;
  escalate_to_id?: string | null;
  is_active?: boolean;
}

export interface SLARuleUpdate {
  name?: string;
  priority?: RequestPriority;
  category_id?: string | null;
  first_response_hours?: number;
  resolution_hours?: number;
  business_hours_only?: boolean;
  escalation_enabled?: boolean;
  escalation_after_hours?: number | null;
  escalate_to_id?: string | null;
  is_active?: boolean;
}

// Comment interfaces
export interface Comment {
  id: string;
  request_id: string;
  author_id: string;
  author_name: string;
  author_avatar: string | null;
  content: string;
  comment_type: CommentType;
  created_at: string;
}

export interface CommentCreate {
  content: string;
  comment_type?: CommentType;
}

// Attachment interfaces
export interface Attachment {
  id: string;
  request_id: string;
  filename: string;
  file_type: string;
  file_size: number;
  url: string;
  uploaded_by_id: string;
  created_at: string;
}

// Activity Log interfaces
export interface ActivityLog {
  id: string;
  request_id: string;
  user_id: string;
  user_name: string;
  action: string;
  details: string | null;
  created_at: string;
}

// SLA Info interfaces
export interface SLAInfo {
  first_response_target: string;
  first_response_actual: string | null;
  first_response_status: SLAStatus;
  resolution_target: string;
  resolution_actual: string | null;
  resolution_status: SLAStatus;
}

// Request interfaces
export interface Request {
  id: string;
  ticket_id: string;
  title: string;
  description: string;
  status: RequestStatus;
  priority: RequestPriority;
  category_id: string;
  subcategory_id: string | null;
  category_name: string;
  subcategory_name: string | null;
  requester_id: string;
  requester_name: string;
  requester_email: string;
  requester_avatar: string | null;
  assignee_id: string | null;
  assignee_name: string | null;
  assignee_avatar: string | null;
  due_date: string | null;
  first_response_at: string | null;
  resolved_at: string | null;
  closed_at: string | null;
  sla_info: SLAInfo | null;
  created_at: string;
  updated_at: string;
}

export interface RequestDetail extends Request {
  comments: Comment[];
  attachments: Attachment[];
  activity_log: ActivityLog[];
}

export interface RequestCreate {
  title: string;
  description: string;
  category_id: string;
  subcategory_id?: string | null;
  priority?: RequestPriority;
  due_date?: string | null;
}

export interface RequestUpdate {
  title?: string;
  description?: string;
  category_id?: string;
  subcategory_id?: string | null;
  priority?: RequestPriority;
  status?: RequestStatus;
  assignee_id?: string | null;
  due_date?: string | null;
}

export interface RequestListParams {
  status?: string;
  priority?: string;
  category_id?: string;
  assignee_id?: string;
  requester_id?: string;
  search?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
  sort_by?: string;
  sort_order?: string;
  user_id?: string;
  user_role?: UserRole;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

// Bulk Operations
export interface BulkUpdateRequest {
  request_ids: string[];
  status?: RequestStatus;
  priority?: RequestPriority;
  assignee_id?: string;
}

// Notification interfaces
export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export interface NotificationPreferences {
  new_request_assigned_email: boolean;
  new_request_assigned_inapp: boolean;
  status_changed_email: boolean;
  status_changed_inapp: boolean;
  new_comment_public_email: boolean;
  new_comment_public_inapp: boolean;
  new_comment_internal_email: boolean;
  new_comment_internal_inapp: boolean;
  sla_warning_email: boolean;
  sla_warning_inapp: boolean;
  sla_breached_email: boolean;
  sla_breached_inapp: boolean;
  daily_digest_email: boolean;
  weekly_summary_email: boolean;
}

// Settings interfaces
export interface GeneralSettings {
  company_name: string;
  support_email: string;
  timezone: string;
  date_format: string;
  business_hours_start: string;
  business_hours_end: string;
  working_days: string[];
  theme: string;
}

// Report interfaces
export interface DashboardKPIs {
  total_requests: number;
  total_requests_change: number;
  open_requests: number;
  resolved_requests: number;
  resolved_requests_change: number;
  avg_resolution_hours: number;
  avg_resolution_change: number;
  sla_compliance_rate: number;
}

export interface StatusDistribution {
  status: RequestStatus;
  count: number;
  percentage: number;
}

export interface RequestTrend {
  date: string;
  created: number;
  resolved: number;
}

export interface CategoryBreakdown {
  category_id: string;
  category_name: string;
  count: number;
  percentage: number;
}

export interface AgentPerformance {
  agent_id: string;
  agent_name: string;
  agent_avatar: string | null;
  assigned_count: number;
  resolved_count: number;
  avg_resolution_hours: number;
  sla_compliance_rate: number;
}

// Auth context interface
export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}
