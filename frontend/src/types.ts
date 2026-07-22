/**
 * TypeScript types for Service Request Tracker
 */

// Enums as string literal unions
export type UserRole = 'employee' | 'agent' | 'admin';
export type UserStatus = 'active' | 'inactive' | 'pending';
export type RequestStatus = 'open' | 'in_progress' | 'pending' | 'resolved' | 'closed';
export type Priority = 'low' | 'medium' | 'high' | 'critical';
export type SLAStatus = 'on_track' | 'at_risk' | 'breached';
export type CommentType = 'public' | 'internal';
export type ActivityAction = 
  | 'created' 
  | 'status_changed' 
  | 'priority_changed' 
  | 'assigned' 
  | 'comment_added' 
  | 'comment_edited' 
  | 'comment_deleted' 
  | 'attachment_added' 
  | 'attachment_deleted' 
  | 'sla_warning' 
  | 'sla_breach';
export type NotificationType = 
  | 'request_assigned' 
  | 'status_changed' 
  | 'new_comment' 
  | 'sla_warning' 
  | 'sla_breach';

// User interfaces
export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  department: string | null;
  role: UserRole;
  status: UserStatus;
  avatar_url: string | null;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserCreate {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  department?: string;
  role?: UserRole;
}

export interface UserUpdate {
  first_name?: string;
  last_name?: string;
  department?: string;
  role?: UserRole;
  status?: UserStatus;
}

// Auth interfaces
export interface LoginRequest {
  email: string;
  password: string;
  role?: UserRole;
}

export interface LoginResponse {
  user: User;
  access_token: string;
  token_type: string;
}

// Category interfaces
export interface Category {
  id: string;
  name: string;
  description: string | null;
  parent_id: string | null;
  icon: string | null;
  default_assignee_id: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CategoryCreate {
  name: string;
  description?: string;
  parent_id?: string;
  icon?: string;
  default_assignee_id?: string;
  sort_order?: number;
}

export interface CategoryUpdate {
  name?: string;
  description?: string;
  parent_id?: string;
  icon?: string;
  default_assignee_id?: string;
  sort_order?: number;
  is_active?: boolean;
}

// SLA Rule interfaces
export interface SLARule {
  id: string;
  name: string;
  priority: Priority | null;
  category_id: string | null;
  first_response_hours: number;
  resolution_hours: number;
  escalation_percentage: number;
  notify_user_ids: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SLARuleCreate {
  name: string;
  priority?: Priority;
  category_id?: string;
  first_response_hours: number;
  resolution_hours: number;
  escalation_percentage?: number;
  notify_user_ids?: string[];
}

export interface SLARuleUpdate {
  name?: string;
  priority?: Priority;
  category_id?: string;
  first_response_hours?: number;
  resolution_hours?: number;
  escalation_percentage?: number;
  notify_user_ids?: string[];
  is_active?: boolean;
}

// Attachment interfaces
export interface Attachment {
  id: string;
  request_id: string | null;
  comment_id: string | null;
  filename: string;
  original_filename: string;
  file_path: string;
  file_size: number;
  mime_type: string;
  uploaded_by: string;
  is_deleted: boolean;
  created_at: string;
}

// Comment interfaces
export interface Comment {
  id: string;
  request_id: string;
  user_id: string;
  user: User | null;
  content: string;
  comment_type: CommentType;
  attachments: Attachment[];
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
}

export interface CommentCreate {
  content: string;
  comment_type?: CommentType;
}

export interface CommentUpdate {
  content?: string;
}

// Activity Log interfaces
export interface ActivityLog {
  id: string;
  request_id: string;
  user_id: string;
  user: User | null;
  action: ActivityAction;
  old_value: string | null;
  new_value: string | null;
  ip_address: string | null;
  created_at: string;
}

// Service Request interfaces
export interface ServiceRequest {
  id: string;
  ticket_id: string;
  title: string;
  description: string;
  category_id: string;
  requester_id: string;
  requester: User | null;
  assignee_id: string | null;
  assignee: User | null;
  category: Category | null;
  status: RequestStatus;
  priority: Priority;
  due_date: string | null;
  sla_rule_id: string | null;
  sla_status: SLAStatus;
  first_response_at: string | null;
  resolved_at: string | null;
  closed_at: string | null;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
}

export interface ServiceRequestDetail extends ServiceRequest {
  comments: Comment[];
  attachments: Attachment[];
  activity_log: ActivityLog[];
}

export interface RequestCreate {
  title: string;
  description: string;
  category_id: string;
  priority?: Priority;
  due_date?: string;
  assignee_id?: string;
}

export interface RequestUpdate {
  title?: string;
  description?: string;
  category_id?: string;
  priority?: Priority;
  status?: RequestStatus;
  due_date?: string;
  assignee_id?: string;
}

export interface BulkOperation {
  request_ids: string[];
  operation: 'status' | 'assign' | 'priority' | 'delete';
  value?: string;
}

// Dashboard interfaces
export interface KPIStats {
  total_requests: number;
  open_requests: number;
  resolved_requests: number;
  avg_resolution_hours: number;
}

export interface StatusDistribution {
  status: RequestStatus;
  count: number;
}

export interface RequestTrend {
  date: string;
  created: number;
  resolved: number;
}

export interface DashboardData {
  kpis: KPIStats;
  status_distribution: StatusDistribution[];
  trends: RequestTrend[];
  recent_requests: ServiceRequest[];
}

// Reports interfaces
export interface AgentPerformance {
  agent_id: string;
  agent_name: string;
  assigned_count: number;
  resolved_count: number;
  avg_resolution_hours: number;
  sla_compliance_percentage: number;
}

export interface ReportSummary {
  period_start: string;
  period_end: string;
  total_requests: number;
  resolution_rate: number;
  avg_first_response_hours: number;
  avg_resolution_hours: number;
  sla_compliance_rate: number;
}

export interface VolumeByWeek {
  week: string;
  count: number;
}

export interface RequestsByCategory {
  category_id: string;
  category_name: string;
  count: number;
}

export interface ReportData {
  summary: ReportSummary;
  volume_by_week: VolumeByWeek[];
  requests_by_category: RequestsByCategory[];
  status_distribution: StatusDistribution[];
  agent_performance: AgentPerformance[];
}

// Notification interfaces
export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  content: string;
  read: boolean;
  created_at: string;
}

// Settings interfaces
export interface GeneralSettings {
  organization_name: string;
  support_email: string;
  timezone: string;
  date_format: string;
  default_language: string;
  business_hours_start: string;
  business_hours_end: string;
}

export interface NotificationSettings {
  new_request_assigned: boolean;
  request_status_changed: boolean;
  new_comment: boolean;
  sla_warning: boolean;
  sla_breach: boolean;
  daily_summary: boolean;
  email_enabled: boolean;
  in_app_enabled: boolean;
}

// Request filters interface
export interface RequestFilters {
  status?: RequestStatus[];
  priority?: Priority[];
  category_id?: string;
  search?: string;
  assignee_id?: string;
  page?: number;
  page_size?: number;
}

// Health check
export interface HealthCheck {
  status: string;
  version: string;
}

// Auth state
export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}
