// User types
export type UserRole = 'employee' | 'agent' | 'admin';

export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  department: string | null;
  phone: string | null;
  avatar_url: string | null;
  is_active: boolean;
  last_login: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserSummary {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  avatar_url: string | null;
}

export interface UserCreate {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role?: UserRole;
  department?: string;
  phone?: string;
}

export interface UserUpdate {
  first_name?: string;
  last_name?: string;
  role?: UserRole;
  department?: string;
  phone?: string;
  is_active?: boolean;
}

// Request types
export type RequestStatus = 'open' | 'in_progress' | 'pending' | 'resolved' | 'closed';
export type RequestPriority = 'low' | 'medium' | 'high' | 'critical';
export type SLAStatus = 'on_track' | 'at_risk' | 'overdue';

export interface Request {
  id: string;
  request_number: string;
  subject: string;
  description: string;
  category_id: string;
  subcategory_id: string | null;
  priority: RequestPriority;
  status: RequestStatus;
  requester_id: string;
  assigned_to_id: string | null;
  created_by_id: string;
  due_date: string | null;
  first_response_at: string | null;
  resolved_at: string | null;
  closed_at: string | null;
  sla_rule_id: string | null;
  sla_breach: boolean;
  sla_status: SLAStatus;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
}

export interface RequestWithDetails extends Request {
  requester: UserSummary | null;
  assigned_to: UserSummary | null;
  category: Category | null;
  subcategory: SubCategory | null;
}

export interface RequestListItem {
  id: string;
  request_number: string;
  subject: string;
  status: RequestStatus;
  priority: RequestPriority;
  requester: UserSummary | null;
  assigned_to: UserSummary | null;
  category: Category | null;
  sla_status: SLAStatus;
  created_at: string;
  updated_at: string;
}

export interface RequestCreate {
  subject: string;
  description: string;
  category_id: string;
  subcategory_id?: string;
  priority?: RequestPriority;
  due_date?: string;
  requested_for_id?: string;
}

export interface RequestUpdate {
  subject?: string;
  description?: string;
  category_id?: string;
  subcategory_id?: string;
  priority?: RequestPriority;
  status?: RequestStatus;
  assigned_to_id?: string;
  due_date?: string;
}

export interface RequestListResponse {
  items: RequestListItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

// Category types
export interface Category {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CategoryCreate {
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  sort_order?: number;
}

export interface CategoryUpdate {
  name?: string;
  description?: string;
  icon?: string;
  color?: string;
  sort_order?: number;
  is_active?: boolean;
}

export interface SubCategory {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// SLA Rule types
export interface SLARule {
  id: string;
  name: string;
  description: string | null;
  priorities: RequestPriority[];
  category_ids: string[];
  first_response_hours: number;
  resolution_hours: number;
  business_hours_only: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SLARuleCreate {
  name: string;
  description?: string;
  priorities?: RequestPriority[];
  category_ids?: string[];
  first_response_hours: number;
  resolution_hours: number;
  business_hours_only?: boolean;
}

export interface SLARuleUpdate {
  name?: string;
  description?: string;
  priorities?: RequestPriority[];
  category_ids?: string[];
  first_response_hours?: number;
  resolution_hours?: number;
  business_hours_only?: boolean;
  is_active?: boolean;
}

// Comment types
export interface Comment {
  id: string;
  request_id: string;
  author_id: string;
  author: UserSummary | null;
  content: string;
  is_internal: boolean;
  parent_id: string | null;
  is_edited: boolean;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
}

export interface CommentCreate {
  content: string;
  is_internal?: boolean;
  parent_id?: string;
}

// Attachment types
export interface Attachment {
  id: string;
  request_id: string | null;
  comment_id: string | null;
  filename: string;
  original_name: string;
  mime_type: string;
  file_size: number;
  storage_path: string;
  uploaded_by_id: string;
  uploaded_by: UserSummary | null;
  is_deleted: boolean;
  created_at: string;
}

// Activity types
export type ActivityType = 
  | 'created'
  | 'status_change'
  | 'assignment'
  | 'priority_change'
  | 'comment_added'
  | 'attachment_added'
  | 'attachment_removed'
  | 'sla_breach'
  | 'updated';

export interface Activity {
  id: string;
  request_id: string;
  activity_type: ActivityType;
  description: string;
  old_value: string | null;
  new_value: string | null;
  performed_by_id: string;
  performed_by: UserSummary | null;
  created_at: string;
}

// Dashboard types
export interface DashboardKPIs {
  open_requests: number;
  pending_requests: number;
  resolved_today: number;
  avg_resolution_time_hours: number;
  sla_compliance_rate: number;
  overdue_requests: number;
}

export interface ChartDataPoint {
  label: string;
  value: number;
  color?: string;
}

export interface DashboardCharts {
  status_distribution: ChartDataPoint[];
  priority_distribution: ChartDataPoint[];
  trend_data: ChartDataPoint[];
}

// Report types
export interface ReportSummary {
  total_requests: number;
  resolved_requests: number;
  avg_resolution_time_hours: number;
  avg_first_response_time_hours: number;
  sla_compliance_rate: number;
}

export interface AgentPerformance {
  agent: UserSummary;
  requests_handled: number;
  resolved: number;
  avg_resolution_time_hours: number;
  avg_first_response_time_hours: number;
  sla_compliance_rate: number;
  current_open: number;
}

// Settings types
export interface GeneralSettings {
  application_name: string;
  operation_mode: string;
  logo_url: string | null;
  timezone: string;
  date_format: string;
  business_hours_start: string;
  business_hours_end: string;
  working_days: number[];
}

export interface NotificationPreferences {
  request_created: boolean;
  request_assigned: boolean;
  status_changed: boolean;
  comment_added: boolean;
  sla_warning: boolean;
  sla_breach: boolean;
  email_enabled: boolean;
  in_app_enabled: boolean;
}

// Bulk action types
export type BulkActionType = 'assign' | 'change_status' | 'change_priority' | 'delete';

export interface BulkActionRequest {
  request_ids: string[];
  action: BulkActionType;
  value?: string;
}

// Auth types
export interface LoginRequest {
  email: string;
  password: string;
  remember_me?: boolean;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: User;
}

// Filter types
export interface RequestFilters {
  status?: RequestStatus[];
  priority?: RequestPriority[];
  category_id?: string[];
  assigned_to_id?: string[];
  sla_status?: SLAStatus;
  search?: string;
  start_date?: string;
  end_date?: string;
}
