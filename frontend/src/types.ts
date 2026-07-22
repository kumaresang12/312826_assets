/**
 * TypeScript interfaces for Service Desk API
 */

// Enums as string literal unions
export type UserRole = 'employee' | 'agent' | 'admin';
export type RequestStatus = 'New' | 'In Progress' | 'Pending' | 'Resolved' | 'Closed';
export type Priority = 'Low' | 'Medium' | 'High' | 'Critical';
export type SLAStatus = 'On Track' | 'At Risk' | 'Breached';

// User types
export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  created_at: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  role: UserRole;
}

export interface LoginResponse {
  user: User;
  token: string;
}

// Category types
export interface SubCategory {
  id: string;
  name: string;
}

export interface Category {
  id: string;
  name: string;
  sub_categories: SubCategory[];
}

export interface CategoryCreate {
  name: string;
  sub_categories: string[];
}

// Agent types
export interface Agent {
  id: string;
  user_id: string;
  name: string;
  email: string;
  assigned_requests: number;
  resolved_requests: number;
}

// Attachment types
export interface Attachment {
  id: string;
  filename: string;
  size: string;
  uploaded_at: string;
  uploaded_by: string;
}

// Comment types
export interface Comment {
  id: string;
  request_id: string;
  author_id: string;
  author_name: string;
  content: string;
  is_internal: boolean;
  created_at: string;
  attachments: Attachment[];
}

export interface CommentCreate {
  content: string;
  is_internal: boolean;
}

// Activity log types
export interface ActivityLog {
  id: string;
  request_id: string;
  action: string;
  description: string;
  user_id: string;
  user_name: string;
  created_at: string;
}

// Service Request types
export interface ServiceRequest {
  id: string;
  title: string;
  description: string;
  category: string;
  sub_category: string;
  priority: Priority;
  status: RequestStatus;
  requester_id: string;
  requester_name: string;
  assignee_id: string | null;
  assignee_name: string | null;
  due_date: string | null;
  sla_status: SLAStatus;
  created_at: string;
  updated_at: string;
  attachments: Attachment[];
  comments: Comment[];
  activity_log: ActivityLog[];
}

export interface ServiceRequestSummary {
  id: string;
  title: string;
  requester_name: string;
  category: string;
  priority: Priority;
  status: RequestStatus;
  assignee_name: string | null;
  created_at: string;
  sla_status: SLAStatus;
}

export interface ServiceRequestCreate {
  title: string;
  description: string;
  category: string;
  sub_category: string;
  priority: Priority;
  due_date?: string | null;
  assignee_id?: string | null;
}

export interface ServiceRequestUpdate {
  title?: string;
  description?: string;
  category?: string;
  sub_category?: string;
  priority?: Priority;
  status?: RequestStatus;
  assignee_id?: string | null;
  due_date?: string | null;
}

// Bulk action types
export interface BulkStatusUpdate {
  request_ids: string[];
  status: RequestStatus;
}

export interface BulkAssignUpdate {
  request_ids: string[];
  assignee_id: string;
}

// Report types
export interface KPIMetrics {
  total_requests: number;
  open_requests: number;
  resolved_requests: number;
  avg_resolution_time_hours: number;
  sla_compliance_rate: number;
}

export interface StatusDistribution {
  status: string;
  count: number;
  percentage: number;
}

export interface CategoryDistribution {
  category: string;
  count: number;
  percentage: number;
}

export interface RequestTrend {
  date: string;
  new_requests: number;
  resolved_requests: number;
}

export interface AgentPerformance {
  agent_id: string;
  agent_name: string;
  assigned_count: number;
  resolved_count: number;
  avg_resolution_hours: number;
  satisfaction_score: number;
}

export interface ReportData {
  kpis: KPIMetrics;
  status_distribution: StatusDistribution[];
  category_distribution: CategoryDistribution[];
  trends: RequestTrend[];
  agent_performance: AgentPerformance[];
}

// SLA types
export interface SLARule {
  id: string;
  priority: Priority;
  response_time_hours: number;
  resolution_time_hours: number;
}

export interface SLARuleCreate {
  priority: Priority;
  response_time_hours: number;
  resolution_time_hours: number;
}

// Settings types
export interface GeneralSettings {
  company_name: string;
  support_email: string;
  auto_assign_enabled: boolean;
  max_attachment_size_mb: number;
}

export interface NotificationPreferences {
  email_on_new_request: boolean;
  email_on_status_change: boolean;
  email_on_comment: boolean;
  email_on_assignment: boolean;
}

// Notification types
export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
  link: string | null;
}

// Filter types
export interface RequestFilters {
  status?: RequestStatus;
  priority?: Priority;
  category?: string;
  assignee_id?: string;
  requester_id?: string;
  search?: string;
  page?: number;
  page_size?: number;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
}
