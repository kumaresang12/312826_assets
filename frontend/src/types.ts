/**
 * TypeScript interfaces for the Service Request Tracker application.
 * These types match the backend Pydantic schemas.
 */

// =====================
// Enums
// =====================

export type UserRole = "employee" | "agent" | "admin";
export type UserStatus = "active" | "inactive" | "pending";
export type RequestStatus = "new" | "open" | "in_progress" | "pending" | "resolved" | "closed" | "cancelled";
export type Priority = "low" | "medium" | "high" | "critical";
export type CommentType = "public" | "internal";
export type ActivityType = "created" | "status_changed" | "priority_changed" | "assigned" | "reassigned" | "comment_added" | "attachment_added" | "sla_updated" | "closed";
export type SLAStatus = "on_track" | "at_risk" | "breached";

// =====================
// User Types
// =====================

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  status: UserStatus;
  department: string | null;
  avatar_url: string | null;
  created_at: string;
  last_active: string | null;
}

export interface UserCreate {
  email: string;
  name: string;
  password: string;
  role: UserRole;
  status?: UserStatus;
  department?: string | null;
}

export interface UserUpdate {
  name?: string;
  role?: UserRole;
  status?: UserStatus;
  department?: string | null;
  avatar_url?: string | null;
}

export interface UserInvite {
  email: string;
  role: UserRole;
  send_invitation?: boolean;
}

// =====================
// Category Types
// =====================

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
  is_active: boolean;
  sub_categories: SubCategory[];
}

export interface CategoryCreate {
  name: string;
  description?: string | null;
  icon?: string | null;
  is_active?: boolean;
}

export interface CategoryUpdate {
  name?: string;
  description?: string | null;
  icon?: string | null;
  is_active?: boolean;
}

export interface SubCategoryCreate {
  name: string;
  description?: string | null;
  is_active?: boolean;
}

// =====================
// SLA Rule Types
// =====================

export interface SLARule {
  id: string;
  priority: Priority;
  first_response_hours: number;
  resolution_hours: number;
  escalation_hours: number;
}

export interface SLARuleUpdate {
  first_response_hours?: number;
  resolution_hours?: number;
  escalation_hours?: number;
}

// =====================
// Attachment Types
// =====================

export interface Attachment {
  id: string;
  request_id: string;
  filename: string;
  file_size: number;
  file_type: string;
  url: string;
  uploaded_by: string;
  uploaded_by_name: string;
  uploaded_at: string;
}

// =====================
// Comment Types
// =====================

export interface Comment {
  id: string;
  request_id: string;
  author_id: string;
  author_name: string;
  author_avatar: string | null;
  content: string;
  comment_type: CommentType;
  created_at: string;
  attachments: Attachment[];
}

export interface CommentCreate {
  content: string;
  comment_type?: CommentType;
}

// =====================
// Activity Log Types
// =====================

export interface ActivityLog {
  id: string;
  request_id: string;
  user_id: string;
  user_name: string;
  activity_type: ActivityType;
  description: string;
  old_value: string | null;
  new_value: string | null;
  created_at: string;
}

// =====================
// Service Request Types
// =====================

export interface ServiceRequest {
  id: string;
  ticket_id: string;
  title: string;
  category_id: string;
  category_name: string;
  sub_category_id: string | null;
  sub_category_name: string | null;
  priority: Priority;
  description: string;
  status: RequestStatus;
  created_by: string;
  created_by_name: string;
  assignee_id: string | null;
  assignee_name: string | null;
  due_date: string | null;
  created_at: string;
  updated_at: string;
  first_response_at: string | null;
  resolved_at: string | null;
  sla_status: SLAStatus;
  response_sla_remaining: number | null;
  resolution_sla_remaining: number | null;
}

export interface ServiceRequestDetail extends ServiceRequest {
  comments: Comment[];
  attachments: Attachment[];
  activity_log: ActivityLog[];
}

export interface ServiceRequestCreate {
  title: string;
  category_id: string;
  sub_category_id?: string | null;
  priority: Priority;
  description: string;
  due_date?: string | null;
  preferred_assignee_id?: string | null;
}

export interface ServiceRequestUpdate {
  title?: string;
  category_id?: string;
  sub_category_id?: string | null;
  priority?: Priority;
  description?: string;
  status?: RequestStatus;
  assignee_id?: string | null;
  due_date?: string | null;
}

// =====================
// Bulk Action Types
// =====================

export interface BulkStatusUpdate {
  request_ids: string[];
  status: RequestStatus;
}

export interface BulkAssignUpdate {
  request_ids: string[];
  assignee_id: string;
}

export interface BulkPriorityUpdate {
  request_ids: string[];
  priority: Priority;
}

export interface BulkActionResult {
  success_count: number;
  failure_count: number;
  failed_ids: string[];
}

// =====================
// Authentication Types
// =====================

export interface LoginRequest {
  email: string;
  password: string;
  role: UserRole;
  remember_me?: boolean;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: User;
}

// =====================
// Notification Types
// =====================

export interface NotificationPreference {
  event: string;
  email: boolean;
  in_app: boolean;
  push: boolean;
}

export interface NotificationSettings {
  preferences: NotificationPreference[];
  email_frequency: string;
  quiet_hours_start: string | null;
  quiet_hours_end: string | null;
}

// =====================
// Organization Settings
// =====================

export interface OrganizationSettings {
  name: string;
  logo_url: string | null;
  timezone: string;
  date_format: string;
  default_priority: Priority;
  auto_close_days: number;
  business_hours_start: string;
  business_hours_end: string;
  business_days: number[];
}

// =====================
// Report Types
// =====================

export interface KPISummary {
  total_requests: number;
  created_count: number;
  resolved_count: number;
  open_count: number;
  avg_resolution_hours: number;
  sla_compliance_rate: number;
  avg_first_response_hours: number;
  total_change_pct: number;
  open_change_pct: number;
  resolved_change_pct: number;
  resolution_time_change_pct: number;
}

export interface AgentPerformance {
  agent_id: string;
  agent_name: string;
  agent_avatar: string | null;
  assigned_count: number;
  resolved_count: number;
  avg_resolution_hours: number;
  sla_compliance_rate: number;
  satisfaction_score: number | null;
}

export interface RequestsByCategory {
  category_id: string;
  category_name: string;
  count: number;
  percentage: number;
}

export interface RequestTrend {
  date: string;
  created: number;
  resolved: number;
}

export interface ReportData {
  kpi_summary: KPISummary;
  agent_performance: AgentPerformance[];
  requests_by_category: RequestsByCategory[];
  request_trends: RequestTrend[];
}

// =====================
// Pagination Types
// =====================

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

// =====================
// Filter Types
// =====================

export interface RequestFilters {
  status?: RequestStatus[];
  priority?: Priority[];
  category_id?: string;
  assignee_id?: string;
  search?: string;
  created_from?: string;
  created_to?: string;
  page?: number;
  page_size?: number;
  sort_by?: string;
  sort_desc?: boolean;
}

// =====================
// Status/Priority Display Helpers
// =====================

export const STATUS_LABELS: Record<RequestStatus, string> = {
  new: "New",
  open: "Open",
  in_progress: "In Progress",
  pending: "Pending",
  resolved: "Resolved",
  closed: "Closed",
  cancelled: "Cancelled",
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

export const STATUS_COLORS: Record<RequestStatus, string> = {
  new: "#3b82f6",       // blue
  open: "#8b5cf6",      // purple
  in_progress: "#f59e0b", // amber
  pending: "#6b7280",   // gray
  resolved: "#10b981",  // green
  closed: "#6b7280",    // gray
  cancelled: "#ef4444", // red
};

export const PRIORITY_COLORS: Record<Priority, string> = {
  low: "#6b7280",       // gray
  medium: "#3b82f6",    // blue
  high: "#f59e0b",      // amber
  critical: "#ef4444",  // red
};

export const SLA_COLORS: Record<SLAStatus, string> = {
  on_track: "#10b981",  // green
  at_risk: "#f59e0b",   // amber
  breached: "#ef4444",  // red
};
