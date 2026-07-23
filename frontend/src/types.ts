/**
 * TypeScript interfaces for Service Request Tracker
 */

// ==================== Enums ====================

export type UserRole = 'Employee' | 'Agent' | 'Admin';

export type RequestStatus = 'Open' | 'In Progress' | 'Pending' | 'Resolved' | 'Closed' | 'Cancelled';

export type RequestPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export type SLAStatus = 'on_track' | 'at_risk' | 'breached';

export type CommentType = 'public' | 'internal';

export type ActivityType =
  | 'created'
  | 'status_changed'
  | 'priority_changed'
  | 'assignee_changed'
  | 'comment_added'
  | 'internal_note_added'
  | 'file_attached'
  | 'file_removed'
  | 'due_date_changed'
  | 'sla_breached';

// ==================== User ====================

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  department: string | null;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  last_active: string | null;
}

export interface UserLogin {
  email: string;
  password: string;
  role: UserRole;
}

export interface UserLoginResponse {
  user: User;
  token: string;
}

export interface UserInvite {
  email: string;
  role: UserRole;
  send_welcome_email: boolean;
}

// ==================== Category ====================

export interface SubCategory {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  is_active: boolean;
}

export interface Category {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  default_sla_hours: number | null;
  is_active: boolean;
  sub_categories: SubCategory[];
}

export interface CategoryCreate {
  name: string;
  description?: string;
  icon?: string;
}

export interface SubCategoryCreate {
  name: string;
  description?: string;
  category_id: string;
}

// ==================== SLA Rule ====================

export interface SLARule {
  id: string;
  name: string;
  priority: RequestPriority;
  category_id: string | null;
  response_time_hours: number;
  resolution_time_hours: number;
  business_hours_only: boolean;
  escalation_enabled: boolean;
  escalation_contacts: string[];
  is_active: boolean;
}

export interface SLARuleCreate {
  name: string;
  priority: RequestPriority;
  category_id?: string;
  response_time_hours: number;
  resolution_time_hours: number;
  business_hours_only?: boolean;
  escalation_enabled?: boolean;
  escalation_contacts?: string[];
}

// ==================== Attachment ====================

export interface Attachment {
  id: string;
  filename: string;
  file_size: number;
  file_type: string;
  url: string;
  uploaded_by: string;
  uploaded_at: string;
}

// ==================== Comment ====================

export interface Comment {
  id: string;
  request_id: string;
  content: string;
  comment_type: CommentType;
  author_id: string;
  author_name: string;
  author_avatar: string | null;
  created_at: string;
  attachments: Attachment[];
}

export interface CommentCreate {
  content: string;
  comment_type: CommentType;
  request_id: string;
}

// ==================== Activity Log ====================

export interface ActivityLog {
  id: string;
  request_id: string;
  user_id: string;
  user_name: string;
  action: ActivityType;
  details: string | null;
  old_value: string | null;
  new_value: string | null;
  timestamp: string;
}

// ==================== Service Request ====================

export interface ServiceRequest {
  id: string;
  ticket_id: string;
  title: string;
  description: string;
  category_id: string;
  sub_category_id: string;
  category_name: string;
  sub_category_name: string;
  priority: RequestPriority;
  status: RequestStatus;
  requester_id: string;
  requester_name: string;
  requester_email: string;
  requester_department: string | null;
  assignee_id: string | null;
  assignee_name: string | null;
  due_date: string | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  closed_at: string | null;
  sla_status: SLAStatus;
  sla_response_deadline: string | null;
  sla_resolution_deadline: string | null;
  first_response_at: string | null;
  pending_reason: string | null;
  attachments: Attachment[];
}

export interface ServiceRequestDetail extends ServiceRequest {
  comments: Comment[];
  activity_log: ActivityLog[];
}

export interface ServiceRequestCreate {
  title: string;
  description: string;
  category_id: string;
  sub_category_id: string;
  priority: RequestPriority;
  due_date?: string;
  assignee_id?: string;
}

export interface ServiceRequestUpdate {
  title?: string;
  description?: string;
  status?: RequestStatus;
  priority?: RequestPriority;
  assignee_id?: string;
  due_date?: string;
  pending_reason?: string;
}

// ==================== Bulk Actions ====================

export interface BulkStatusChange {
  request_ids: string[];
  new_status: RequestStatus;
}

export interface BulkAssign {
  request_ids: string[];
  assignee_id: string;
}

export interface BulkPriorityChange {
  request_ids: string[];
  new_priority: RequestPriority;
}

export interface BulkActionResult {
  success_count: number;
  failure_count: number;
  failed_ids: string[];
}

// ==================== Reports ====================

export interface KPISummary {
  total_requests: number;
  total_requests_change: number;
  open_requests: number;
  open_requests_change: number;
  resolved_requests: number;
  resolved_requests_change: number;
  avg_resolution_time_hours: number;
  avg_resolution_time_change: number;
  sla_compliance_rate: number;
  sla_compliance_change: number;
  first_response_time_hours: number;
  first_response_time_change: number;
}

export interface StatusDistribution {
  status: RequestStatus;
  count: number;
  percentage: number;
}

export interface VolumeByWeek {
  week_start: string;
  week_label: string;
  created_count: number;
  resolved_count: number;
}

export interface CategoryDistribution {
  category_name: string;
  count: number;
  percentage: number;
}

export interface ResolutionTimeTrend {
  date: string;
  avg_resolution_time: number;
  p90_resolution_time: number;
  sla_target: number;
}

export interface AgentPerformance {
  agent_id: string;
  agent_name: string;
  requests_assigned: number;
  requests_resolved: number;
  avg_resolution_time_hours: number;
  sla_compliance_rate: number;
}

export interface ReportData {
  kpi_summary: KPISummary;
  status_distribution: StatusDistribution[];
  volume_by_week: VolumeByWeek[];
  category_distribution: CategoryDistribution[];
  resolution_time_trend: ResolutionTimeTrend[];
  agent_performance: AgentPerformance[];
}

// ==================== Settings ====================

export interface GeneralSettings {
  organization_name: string;
  logo_url: string | null;
  timezone: string;
  date_format: string;
  business_hours_start: string;
  business_hours_end: string;
  business_days: string[];
  auto_close_days: number;
}

export interface NotificationPreferences {
  email_request_created: boolean;
  email_status_changed: boolean;
  email_new_comment: boolean;
  email_request_assigned: boolean;
  email_sla_warning: boolean;
  in_app_request_created: boolean;
  in_app_status_changed: boolean;
  in_app_new_comment: boolean;
  in_app_request_assigned: boolean;
  in_app_sla_warning: boolean;
  notification_frequency: string;
}

// ==================== Notifications ====================

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

// ==================== Paginated Response ====================

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

// ==================== Request Filters ====================

export interface RequestFilters {
  status?: RequestStatus[];
  priority?: RequestPriority[];
  category_id?: string;
  assignee_id?: string;
  requester_id?: string;
  date_from?: string;
  date_to?: string;
  search?: string;
  page?: number;
  page_size?: number;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
}
