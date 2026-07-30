// Enums as string unions
export type UserRole = 'employee' | 'agent' | 'admin';
export type UserStatus = 'active' | 'inactive';
export type RequestStatus = 'open' | 'in_progress' | 'pending' | 'resolved' | 'closed';
export type RequestPriority = 'low' | 'medium' | 'high';
export type SLAStatus = 'on_track' | 'at_risk' | 'breached';
export type CategoryStatus = 'active' | 'inactive';

// User interfaces
export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  department: string | null;
  phone: string | null;
  status: UserStatus;
  created_at: string;
  updated_at: string;
}

export interface UserCreate {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  department?: string | null;
  phone?: string | null;
  status?: UserStatus;
}

export interface UserUpdate {
  first_name?: string;
  last_name?: string;
  role?: UserRole;
  department?: string | null;
  phone?: string | null;
  status?: UserStatus;
}

// Auth interfaces
export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: User;
  token: string;
}

// Category interfaces
export interface Category {
  id: string;
  name: string;
  description: string | null;
  sla_id: string | null;
  status: CategoryStatus;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface CategoryCreate {
  name: string;
  description?: string | null;
  sla_id?: string | null;
  status?: CategoryStatus;
  display_order?: number;
}

export interface CategoryUpdate {
  name?: string;
  description?: string | null;
  sla_id?: string | null;
  status?: CategoryStatus;
  display_order?: number;
}

// Subcategory interfaces
export interface Subcategory {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  status: CategoryStatus;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface SubcategoryCreate {
  category_id: string;
  name: string;
  description?: string | null;
  status?: CategoryStatus;
  display_order?: number;
}

// SLA Policy interfaces
export interface SLAPolicy {
  id: string;
  name: string;
  description: string | null;
  response_time_low: number;
  response_time_medium: number;
  response_time_high: number;
  resolution_time_low: number;
  resolution_time_medium: number;
  resolution_time_high: number;
  created_at: string;
  updated_at: string;
}

export interface SLAPolicyCreate {
  name: string;
  description?: string | null;
  response_time_low?: number;
  response_time_medium?: number;
  response_time_high?: number;
  resolution_time_low?: number;
  resolution_time_medium?: number;
  resolution_time_high?: number;
}

export interface SLAPolicyUpdate {
  name?: string;
  description?: string | null;
  response_time_low?: number;
  response_time_medium?: number;
  response_time_high?: number;
  resolution_time_low?: number;
  resolution_time_medium?: number;
  resolution_time_high?: number;
}

// Request interfaces
export interface Request {
  id: string;
  ticket_id: string;
  requester_id: string;
  assigned_to_id: string | null;
  category_id: string;
  subcategory_id: string | null;
  subject: string;
  description: string;
  priority: RequestPriority;
  status: RequestStatus;
  resolution_type: string | null;
  resolution_summary: string | null;
  sla_response_due: string | null;
  sla_resolution_due: string | null;
  sla_response_met: boolean | null;
  sla_resolution_met: boolean | null;
  sla_status: SLAStatus;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

export interface RequestWithDetails extends Request {
  requester: User | null;
  assigned_to: User | null;
  category: Category | null;
  subcategory: Subcategory | null;
}

export interface RequestCreate {
  category_id: string;
  subcategory_id?: string | null;
  subject: string;
  description: string;
  priority?: RequestPriority;
}

export interface RequestUpdate {
  category_id?: string;
  subcategory_id?: string | null;
  subject?: string;
  description?: string;
  priority?: RequestPriority;
  status?: RequestStatus;
  assigned_to_id?: string | null;
  resolution_type?: string | null;
  resolution_summary?: string | null;
}

export interface StatusChangeRequest {
  status: RequestStatus;
  comment: string;
  pending_reason?: string | null;
}

export interface AssignRequest {
  agent_id: string;
}

// Comment interfaces
export interface Comment {
  id: string;
  request_id: string;
  user_id: string;
  content: string;
  is_internal: boolean;
  created_at: string;
}

export interface CommentWithUser extends Comment {
  user: User | null;
}

export interface CommentCreate {
  content: string;
  is_internal?: boolean;
}

// Feedback interfaces
export interface Feedback {
  id: string;
  request_id: string;
  user_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

export interface FeedbackCreate {
  rating: number;
  comment?: string | null;
}

// Settings interfaces
export interface SystemSettings {
  email_notifications_enabled: boolean;
  ticket_prefix: string;
  default_priority: RequestPriority;
  session_timeout_minutes: number;
}

export interface SystemSettingsUpdate {
  email_notifications_enabled?: boolean;
  ticket_prefix?: string;
  default_priority?: RequestPriority;
  session_timeout_minutes?: number;
}

// Dashboard metrics
export interface DashboardMetrics {
  total_open: number;
  total_in_progress: number;
  total_pending: number;
  total_resolved: number;
  total_closed: number;
  sla_compliance_today: number;
  sla_compliance_week: number;
  sla_compliance_month: number;
  avg_resolution_time_hours: number;
  requests_by_category: Record<string, number>;
  requests_by_priority: Record<string, number>;
  recent_requests: Request[];
}

export interface AgentDashboardMetrics {
  unassigned_count: number;
  assigned_to_me: number;
  approaching_sla: number;
  breached_sla: number;
  resolved_today: number;
  resolved_week: number;
  urgent_requests: Request[];
}

export interface EmployeeDashboardMetrics {
  open_count: number;
  in_progress_count: number;
  resolved_count: number;
  recent_requests: Request[];
  requests_needing_action: Request[];
}

// Report interfaces
export interface VolumeReportItem {
  date: string;
  category: string;
  status: string;
  count: number;
}

export interface SLAReportItem {
  category: string;
  total: number;
  met: number;
  breached: number;
  compliance_rate: number;
}

export interface AgentPerformanceItem {
  agent_id: string;
  agent_name: string;
  total_resolved: number;
  avg_resolution_hours: number;
  avg_rating: number | null;
  sla_compliance_rate: number;
}

// Pagination
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

// Auth context
export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}
