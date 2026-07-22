/**
 * TypeScript interfaces for Service Request Tracker
 */

// ==================== Enums as String Literal Unions ====================

export type UserRole = 'employee' | 'agent' | 'admin';

export type RequestStatus = 'open' | 'in_progress' | 'pending' | 'resolved' | 'closed';

export type RequestPriority = 'low' | 'medium' | 'high' | 'critical';

export type CommentType = 'public' | 'internal';

// ==================== User Types ====================

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface UserCreate {
  email: string;
  name: string;
  role: UserRole;
  password: string;
}

export interface UserLogin {
  email: string;
  password: string;
  role: UserRole;
}

export interface UserUpdate {
  name?: string;
  role?: UserRole;
  is_active?: boolean;
}

export interface LoginResponse {
  token: string;
  user: User;
}

// ==================== Category Types ====================

export interface SubCategory {
  id: string;
  name: string;
  is_active: boolean;
}

export interface Category {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  sub_categories: SubCategory[];
}

export interface CategoryCreate {
  name: string;
  description?: string;
}

export interface CategoryUpdate {
  name?: string;
  description?: string;
  is_active?: boolean;
}

export interface SubCategoryCreate {
  name: string;
}

// ==================== Attachment Types ====================

export interface Attachment {
  id: string;
  filename: string;
  size: number;
  content_type: string;
  uploaded_by: string;
  uploaded_at: string;
}

// ==================== Comment Types ====================

export interface Comment {
  id: string;
  request_id: string;
  author_id: string;
  author_name: string;
  content: string;
  comment_type: CommentType;
  created_at: string;
  updated_at: string | null;
  attachments: Attachment[];
}

export interface CommentCreate {
  content: string;
  comment_type: CommentType;
}

// ==================== Activity Log Types ====================

export interface ActivityLog {
  id: string;
  request_id: string;
  user_id: string;
  user_name: string;
  action: string;
  details: string | null;
  created_at: string;
}

// ==================== Request Types ====================

export interface RequestCreate {
  title: string;
  description: string;
  category_id: string;
  sub_category_id?: string;
  priority: RequestPriority;
  preferred_due_date?: string;
  preferred_assignee_id?: string;
}

export interface RequestUpdate {
  title?: string;
  description?: string;
  status?: RequestStatus;
  priority?: RequestPriority;
  category_id?: string;
  sub_category_id?: string;
  assignee_id?: string;
}

export interface Request {
  id: string;
  ticket_id: string;
  title: string;
  description: string;
  category_id: string;
  category_name: string;
  sub_category_id: string | null;
  sub_category_name: string | null;
  priority: RequestPriority;
  status: RequestStatus;
  requester_id: string;
  requester_name: string;
  requester_email: string;
  assignee_id: string | null;
  assignee_name: string | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  closed_at: string | null;
  sla_response_due: string | null;
  sla_resolution_due: string | null;
  first_response_at: string | null;
  attachments: Attachment[];
}

export interface RequestDetail extends Request {
  comments: Comment[];
  activity_log: ActivityLog[];
}

export interface RequestListItem {
  id: string;
  ticket_id: string;
  title: string;
  status: RequestStatus;
  priority: RequestPriority;
  category_name: string;
  requester_name: string;
  assignee_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface BulkUpdateRequest {
  request_ids: string[];
  status?: RequestStatus;
  priority?: RequestPriority;
  assignee_id?: string;
}

// ==================== SLA Types ====================

export interface SLARule {
  priority: RequestPriority;
  first_response_hours: number;
  resolution_hours: number;
  business_hours_only: boolean;
}

export interface SLARuleUpdate {
  first_response_hours?: number;
  resolution_hours?: number;
  business_hours_only?: boolean;
}

// ==================== Report Types ====================

export interface KPIMetrics {
  total_requests: number;
  open_requests: number;
  resolved_today: number;
  avg_resolution_hours: number;
  total_trend: number;
  open_trend: number;
  resolved_trend: number;
  resolution_trend: number;
}

export interface StatusDistribution {
  status: RequestStatus;
  count: number;
  percentage: number;
}

export interface TrendDataPoint {
  date: string;
  created: number;
  resolved: number;
}

export interface CategoryDistribution {
  category: string;
  count: number;
}

export interface AgentPerformance {
  agent_id: string;
  agent_name: string;
  assigned: number;
  resolved: number;
  avg_resolution_hours: number;
  sla_met_percentage: number;
  rating: number;
}

export interface ReportSummary {
  total_requests: number;
  resolved_rate: number;
  avg_resolution_hours: number;
  avg_first_response_minutes: number;
  sla_compliance: number;
}

export interface WeeklyVolume {
  week_start: string;
  open_count: number;
  in_progress_count: number;
  pending_count: number;
  resolved_count: number;
  closed_count: number;
}

// ==================== Settings Types ====================

export interface GeneralSettings {
  organization_name: string;
  support_email: string;
  timezone: string;
  date_format: string;
  business_hours_start: string;
  business_hours_end: string;
}

export interface NotificationPreference {
  event: string;
  email: boolean;
  in_app: boolean;
  push: boolean;
}

export interface NotificationPreferences {
  preferences: NotificationPreference[];
}

// ==================== Filter Types ====================

export interface RequestFilters {
  status?: RequestStatus;
  priority?: RequestPriority;
  category_id?: string;
  assignee_id?: string;
  requester_id?: string;
  search?: string;
  start_date?: string;
  end_date?: string;
}
