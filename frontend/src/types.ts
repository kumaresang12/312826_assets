/**
 * TypeScript types for the Service Request Tracker application.
 */

// Enums as string literal unions
export type UserRole = 'employee' | 'agent' | 'admin';

export type RequestStatus = 'new' | 'assigned' | 'in_progress' | 'pending' | 'resolved' | 'closed';

export type RequestPriority = 'critical' | 'high' | 'medium' | 'low';

export type SLAStatus = 'on_track' | 'at_risk' | 'breached';

// User types
export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar: string;
  is_active: boolean;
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
  is_active: boolean;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  is_active: boolean;
  sort_order: number;
  sub_categories: SubCategory[];
}

export interface CategoryCreate {
  name: string;
  description?: string;
  sub_categories?: string[];
}

export interface CategoryUpdate {
  name?: string;
  description?: string;
  is_active?: boolean;
  sort_order?: number;
}

// Attachment type
export interface Attachment {
  id: string;
  filename: string;
  size: number;
  url: string;
}

// Service Request types
export interface ServiceRequest {
  id: string;
  title: string;
  description: string;
  category: string;
  sub_category: string;
  priority: RequestPriority;
  status: RequestStatus;
  submitter: User;
  assignee: User | null;
  attachments: Attachment[];
  due_date: string | null;
  sla_response_deadline: string;
  sla_resolution_deadline: string;
  sla_status: SLAStatus;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

export interface ServiceRequestCreate {
  title: string;
  description: string;
  category: string;
  sub_category: string;
  priority: RequestPriority;
  due_date?: string | null;
  assignee_id?: string | null;
}

export interface ServiceRequestUpdate {
  title?: string;
  description?: string;
  category?: string;
  sub_category?: string;
  priority?: RequestPriority;
  status?: RequestStatus;
  assignee_id?: string | null;
  due_date?: string | null;
}

export interface ServiceRequestListResponse {
  items: ServiceRequest[];
  total: number;
  page: number;
  per_page: number;
}

// Comment types
export interface Comment {
  id: string;
  request_id: string;
  author: User;
  content: string;
  is_internal: boolean;
  created_at: string;
}

export interface CommentCreate {
  content: string;
  is_internal: boolean;
}

// Activity Log type
export interface ActivityLog {
  id: string;
  request_id: string;
  action: string;
  actor: User;
  details: Record<string, unknown>;
  created_at: string;
}

// Dashboard Stats type
export interface DashboardStats {
  total_requests: number;
  open_requests: number;
  resolved_requests: number;
  avg_resolution_time: number;
  status_distribution: Record<string, number>;
  priority_distribution: Record<string, number>;
  requests_by_day: Array<{
    date: string;
    label: string;
    new: number;
    resolved: number;
  }>;
}

// SLA Rule types
export interface SLARule {
  id: string;
  priority: RequestPriority;
  response_time_hours: number;
  resolution_time_hours: number;
  business_hours_only: boolean;
  escalation_email: string;
}

export interface SLARuleUpdate {
  response_time_hours?: number;
  resolution_time_hours?: number;
  business_hours_only?: boolean;
  escalation_email?: string;
}

// Settings types
export interface GeneralSettings {
  company_name: string;
  support_email: string;
  timezone: string;
  working_hours_start: string;
  working_hours_end: string;
  date_format: string;
}

export interface NotificationSetting {
  id: string;
  name: string;
  description: string;
  email_enabled: boolean;
  in_app_enabled: boolean;
}

export interface Settings {
  general: GeneralSettings;
  sla_rules: SLARule[];
  notifications: NotificationSetting[];
}

// Reports types
export interface AgentPerformance {
  agent: User;
  assigned: number;
  resolved: number;
  avg_resolution_hours: number;
  sla_compliance: number;
  satisfaction: number;
}

export interface ReportsData {
  total_requests: number;
  avg_resolution_time: number;
  first_response_time: number;
  sla_compliance: number;
  volume_by_week: Array<{
    week: string;
    critical: number;
    high: number;
    medium: number;
    low: number;
    total: number;
  }>;
  requests_by_category: Array<{
    name: string;
    value: number;
  }>;
  resolution_time_trend: Array<{
    date: string;
    hours: number;
  }>;
  agent_performance: AgentPerformance[];
}

// Request filters type for frontend state
export interface RequestFilters {
  status: RequestStatus[];
  priority: RequestPriority[];
  category: string | null;
  search: string;
  dateRange: {
    start: string | null;
    end: string | null;
  };
}
