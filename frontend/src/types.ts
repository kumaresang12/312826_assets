/**
 * TypeScript interfaces for HelpDesk Portal
 */

// Enums as string literal unions
export type UserRole = "employee" | "agent" | "admin";
export type UserStatus = "active" | "inactive" | "pending";
export type RequestStatus = "new" | "in_progress" | "pending" | "resolved" | "closed" | "cancelled";
export type Priority = "critical" | "high" | "medium" | "low";
export type CommentType = "public" | "internal";
export type ActivityType = "created" | "status_changed" | "assigned" | "priority_changed" | "comment_added" | "attachment_added" | "due_date_changed";

// User interfaces
export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  status: UserStatus;
  phone: string | null;
  department: string | null;
  location: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
  last_login_at: string | null;
}

export interface UserCreate {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  phone?: string;
  department?: string;
  location?: string;
}

export interface UserUpdate {
  first_name?: string;
  last_name?: string;
  role?: UserRole;
  status?: UserStatus;
  phone?: string;
  department?: string;
  location?: string;
}

// Category interfaces
export interface Subcategory {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
  subcategories: Subcategory[];
}

export interface CategoryCreate {
  name: string;
  description?: string;
  is_active?: boolean;
  sort_order?: number;
}

export interface CategoryUpdate {
  name?: string;
  description?: string;
  is_active?: boolean;
  sort_order?: number;
}

export interface SubcategoryCreate {
  name: string;
  description?: string;
  is_active?: boolean;
  sort_order?: number;
}

// Request interfaces
export interface Request {
  id: string;
  ticket_id: string;
  title: string;
  description: string;
  category_id: string;
  subcategory_id: string | null;
  priority: Priority;
  status: RequestStatus;
  requester_id: string;
  assignee_id: string | null;
  due_date: string | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

export interface RequestWithDetails extends Request {
  requester: User | null;
  assignee: User | null;
  category: Category | null;
  subcategory: Subcategory | null;
  comments: Comment[];
  attachments: Attachment[];
  activity_log: Activity[];
}

export interface RequestCreate {
  title: string;
  description: string;
  category_id: string;
  subcategory_id?: string;
  priority?: Priority;
  due_date?: string;
  assignee_id?: string;
}

export interface RequestUpdate {
  title?: string;
  description?: string;
  category_id?: string;
  subcategory_id?: string;
  priority?: Priority;
  due_date?: string;
  assignee_id?: string;
}

export interface RequestEnriched extends Request {
  requester?: User;
  assignee?: User | null;
  category?: Category;
}

// Comment interfaces
export interface Comment {
  id: string;
  request_id: string;
  author_id: string;
  author: User | null;
  content: string;
  comment_type: CommentType;
  created_at: string;
  updated_at: string;
}

export interface CommentCreate {
  content: string;
  comment_type?: CommentType;
}

// Attachment interface
export interface Attachment {
  id: string;
  request_id: string;
  uploaded_by_id: string;
  filename: string;
  file_size: number;
  content_type: string;
  url: string;
  created_at: string;
}

// Activity interface
export interface Activity {
  id: string;
  request_id: string;
  activity_type: ActivityType;
  description: string;
  changed_by_id: string;
  changed_by: User | null;
  old_value: string | null;
  new_value: string | null;
  created_at: string;
}

// SLA Rule interfaces
export interface SLARule {
  id: string;
  name: string;
  priority: Priority;
  category_id: string | null;
  response_time_hours: number;
  resolution_time_hours: number;
  business_hours_only: boolean;
  escalation_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface SLARuleCreate {
  name: string;
  priority: Priority;
  category_id?: string;
  response_time_hours: number;
  resolution_time_hours: number;
  business_hours_only?: boolean;
  escalation_enabled?: boolean;
}

export interface SLARuleUpdate {
  name?: string;
  priority?: Priority;
  category_id?: string;
  response_time_hours?: number;
  resolution_time_hours?: number;
  business_hours_only?: boolean;
  escalation_enabled?: boolean;
}

// Settings interfaces
export interface GeneralSettings {
  organization_name: string;
  logo_url: string | null;
  timezone: string;
  date_format: string;
  business_hours_start: string;
  business_hours_end: string;
  business_days: number[];
}

export interface NotificationSettings {
  new_request_email: boolean;
  new_request_in_app: boolean;
  assigned_email: boolean;
  assigned_in_app: boolean;
  status_changed_email: boolean;
  status_changed_in_app: boolean;
  comment_added_email: boolean;
  comment_added_in_app: boolean;
  sla_at_risk_email: boolean;
  sla_at_risk_in_app: boolean;
  sla_breached_email: boolean;
  sla_breached_in_app: boolean;
}

export interface Settings {
  general: GeneralSettings;
  notifications: NotificationSettings;
}

// Auth interfaces
export interface LoginRequest {
  email: string;
  password: string;
  role: UserRole;
}

export interface LoginResponse {
  success: boolean;
  user: User | null;
  token: string | null;
  message: string | null;
}

// Dashboard interfaces
export interface KPIMetrics {
  total_requests: number;
  open_requests: number;
  resolved_requests: number;
  avg_resolution_time_hours: number | null;
}

export interface StatusBreakdown {
  status: RequestStatus;
  count: number;
  percentage: number;
}

export interface TrendDataPoint {
  date: string;
  count: number;
}

// Report interfaces
export interface ReportSummary {
  total_requests: number;
  resolved_requests: number;
  avg_resolution_time_hours: number | null;
  sla_compliance_rate: number;
  first_response_time_hours: number | null;
  reopen_rate: number;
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
  assigned_count: number;
  resolved_count: number;
  avg_resolution_time_hours: number | null;
  sla_compliance_rate: number;
}

export interface WeeklyVolume {
  week_start: string;
  count: number;
}

// API Response interfaces
export interface PaginationMeta {
  page: number;
  page_size: number;
  total_count: number;
  total_pages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: PaginationMeta;
  error?: {
    code: string;
    message: string;
    details?: Array<{ field: string; message: string }>;
  };
}

// Bulk action interfaces
export interface BulkStatusUpdate {
  request_ids: string[];
  status: RequestStatus;
}

export interface BulkAssignUpdate {
  request_ids: string[];
  assignee_id: string | null;
}

export interface BulkPriorityUpdate {
  request_ids: string[];
  priority: Priority;
}

// Date range filter options
export type DateRangePreset = 
  | "today"
  | "yesterday"
  | "last_7_days"
  | "last_30_days"
  | "this_month"
  | "last_month"
  | "this_quarter"
  | "custom";

export interface DateRange {
  from: string;
  to: string;
}
