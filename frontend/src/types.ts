// User types
export type UserRole = 'employee' | 'agent' | 'admin';

export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  department: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  last_login: string | null;
}

export interface UserCreate {
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  department?: string;
  is_active?: boolean;
  password: string;
}

export interface UserUpdate {
  email?: string;
  first_name?: string;
  last_name?: string;
  role?: UserRole;
  department?: string;
  is_active?: boolean;
}

// Auth types
export interface LoginRequest {
  email: string;
  password: string;
  remember_me?: boolean;
}

export interface LoginResponse {
  user: User;
  token: string;
}

export interface AuthStatus {
  authenticated: boolean;
  user: User | null;
}

// Priority and Status
export type Priority = 'low' | 'medium' | 'high' | 'critical';
export type RequestStatus = 'open' | 'in-progress' | 'pending-info' | 'resolved' | 'closed' | 'cancelled';
export type SLAStatus = 'on-track' | 'at-risk' | 'breached';

// Category types
export interface Category {
  id: string;
  name: string;
  description: string | null;
  parent_id: string | null;
  icon: string | null;
  color: string | null;
  is_active: boolean;
  sort_order: number;
  default_priority: Priority | null;
  default_assignee_id: string | null;
  sla_rule_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface CategoryCreate {
  name: string;
  description?: string;
  parent_id?: string;
  icon?: string;
  color?: string;
  is_active?: boolean;
  sort_order?: number;
  default_priority?: Priority;
  default_assignee_id?: string;
  sla_rule_id?: string;
}

export interface CategoryUpdate {
  name?: string;
  description?: string;
  parent_id?: string;
  icon?: string;
  color?: string;
  is_active?: boolean;
  sort_order?: number;
  default_priority?: Priority;
  default_assignee_id?: string;
  sla_rule_id?: string;
}

// SLA Rule types
export interface EscalationLevel {
  trigger_at: number;
  notify_roles: UserRole[];
  notify_user_ids: string[];
  action: string;
}

export interface BusinessHoursSchedule {
  monday: [string, string] | null;
  tuesday: [string, string] | null;
  wednesday: [string, string] | null;
  thursday: [string, string] | null;
  friday: [string, string] | null;
  saturday: [string, string] | null;
  sunday: [string, string] | null;
}

export interface SLARule {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  priorities: Priority[];
  category_ids: string[];
  response_time_minutes: number;
  resolution_time_minutes: number;
  business_hours_enabled: boolean;
  business_hours: BusinessHoursSchedule | null;
  escalation_enabled: boolean;
  escalation_levels: EscalationLevel[];
  created_at: string;
  updated_at: string;
}

export interface SLARuleCreate {
  name: string;
  description?: string;
  is_active?: boolean;
  priorities?: Priority[];
  category_ids?: string[];
  response_time_minutes?: number;
  resolution_time_minutes?: number;
  business_hours_enabled?: boolean;
  business_hours?: BusinessHoursSchedule;
  escalation_enabled?: boolean;
  escalation_levels?: EscalationLevel[];
}

export interface SLARuleUpdate {
  name?: string;
  description?: string;
  is_active?: boolean;
  priorities?: Priority[];
  category_ids?: string[];
  response_time_minutes?: number;
  resolution_time_minutes?: number;
  business_hours_enabled?: boolean;
  business_hours?: BusinessHoursSchedule;
  escalation_enabled?: boolean;
  escalation_levels?: EscalationLevel[];
}

// SLA Info
export interface SLAInfo {
  rule_id: string | null;
  rule_name: string | null;
  response_deadline: string | null;
  resolution_deadline: string | null;
  response_status: string;
  resolution_status: SLAStatus;
  time_remaining_seconds: number | null;
  breached_at: string | null;
}

// Attachment types
export interface Attachment {
  id: string;
  filename: string;
  file_type: string;
  file_size: number;
  url: string;
  request_id: string | null;
  comment_id: string | null;
  uploaded_by_id: string;
  created_at: string;
}

export interface AttachmentCreate {
  filename: string;
  file_type: string;
  file_size: number;
  url: string;
  request_id?: string;
  comment_id?: string;
}

// Comment types
export interface Comment {
  id: string;
  request_id: string;
  author_id: string;
  author: User | null;
  content: string;
  comment_type: 'public' | 'internal';
  attachments: Attachment[];
  created_at: string;
  updated_at: string | null;
  is_edited: boolean;
}

export interface CommentCreate {
  content: string;
  comment_type?: 'public' | 'internal';
}

export interface CommentUpdate {
  content?: string;
}

// Activity Log types
export type ActivityAction = 
  | 'created'
  | 'status_changed'
  | 'priority_changed'
  | 'assigned'
  | 'unassigned'
  | 'comment_added'
  | 'attachment_added'
  | 'attachment_removed'
  | 'sla_breached'
  | 'resolved'
  | 'closed'
  | 'reopened';

export interface ActivityLogEntry {
  id: string;
  request_id: string;
  actor_id: string;
  actor: User | null;
  action: ActivityAction;
  details: Record<string, string>;
  timestamp: string;
}

// Service Request types
export interface ServiceRequest {
  id: string;
  title: string;
  description: string;
  status: RequestStatus;
  priority: Priority;
  category_id: string;
  subcategory_id: string | null;
  category: Category | null;
  subcategory: Category | null;
  requester_id: string;
  requester: User | null;
  assignee_id: string | null;
  assignee: User | null;
  sla: SLAInfo | null;
  attachments: Attachment[];
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  closed_at: string | null;
}

export interface ServiceRequestCreate {
  title: string;
  description: string;
  category_id: string;
  subcategory_id?: string;
  priority?: Priority;
}

export interface ServiceRequestUpdate {
  title?: string;
  description?: string;
  category_id?: string;
  subcategory_id?: string;
  priority?: Priority;
  status?: RequestStatus;
  assignee_id?: string;
}

// Paginated response
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

// Notification types
export type NotificationEvent =
  | 'request_created'
  | 'request_assigned'
  | 'status_changed'
  | 'comment_added'
  | 'sla_approaching'
  | 'sla_breached'
  | 'request_resolved';

export type NotificationChannel = 'email' | 'in_app' | 'slack' | 'webhook';

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  notification_type: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export interface RoleNotificationRule {
  id: string;
  role: UserRole;
  events: NotificationEvent[];
  channels: NotificationChannel[];
  is_active: boolean;
}

export interface SLANotificationRule {
  id: string;
  name: string;
  trigger: 'approaching' | 'breached';
  threshold_percent: number | null;
  notify_assignee: boolean;
  notify_requester: boolean;
  notify_roles: UserRole[];
  notify_user_ids: string[];
  channels: NotificationChannel[];
  is_active: boolean;
}

export interface CategoryNotificationRule {
  id: string;
  category_id: string;
  events: NotificationEvent[];
  notify_roles: UserRole[];
  notify_user_ids: string[];
  channels: NotificationChannel[];
  is_active: boolean;
}

export interface NotificationConfiguration {
  email_notifications: boolean;
  in_app_notifications: boolean;
  digest_mode: 'immediate' | 'hourly' | 'daily';
  role_rules: RoleNotificationRule[];
  sla_rules: SLANotificationRule[];
  category_rules: CategoryNotificationRule[];
}

// Dashboard and Report types
export interface DashboardStats {
  total_requests: number;
  open_requests: number;
  in_progress_requests: number;
  resolved_requests: number;
  pending_requests: number;
  sla_compliance_rate: number;
  avg_resolution_time_hours: number;
  requests_by_priority: Record<string, number>;
  requests_by_category: Record<string, number>;
  requests_by_status: Record<string, number>;
}

export interface AgentStats {
  assigned_count: number;
  resolved_this_week: number;
  avg_resolution_time_hours: number;
  sla_compliance_rate: number;
  urgent_requests: ServiceRequest[];
  due_today: ServiceRequest[];
}

export interface ReportData {
  period: string;
  total_created: number;
  total_resolved: number;
  avg_resolution_time_hours: number;
  sla_compliance_rate: number;
  by_category: Record<string, number>;
  by_priority: Record<string, number>;
  by_agent: AgentPerformance[];
}

export interface AgentPerformance {
  agent: User;
  assigned: number;
  resolved: number;
  avg_resolution_time_hours: number;
  sla_compliance_rate: number;
}

// Bulk action types
export interface BulkAssignRequest {
  request_ids: string[];
  assignee_id: string;
}

export interface BulkStatusChangeRequest {
  request_ids: string[];
  status: RequestStatus;
}

export interface BulkPriorityChangeRequest {
  request_ids: string[];
  priority: Priority;
}

// Filter types
export interface RequestFilters {
  search?: string;
  status?: RequestStatus[];
  priority?: Priority[];
  category_id?: string;
  assignee_id?: string;
  requester_id?: string;
  sla_status?: SLAStatus[];
  page?: number;
  page_size?: number;
}
