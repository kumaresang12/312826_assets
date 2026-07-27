export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface TicketCreateRequest {
  requester_email: string;
  requester_phone: string;
  title: string;
  description: string;
  impact: 'single_user' | 'department' | 'organization' | 'revenue';
  urgency: 'critical' | 'high' | 'medium' | 'low';
  category?: 'technical' | 'billing' | 'account' | 'other';
  subcategory?: string;
  system_affected?: string;
  error_codes?: string;
  account_number?: string;
  department?: string;
  attachments?: string[];
}

export interface TicketUpdateRequest {
  status?: 'submitted' | 'acknowledged' | 'in_progress' | 'waiting_for_info' | 'resolved' | 'closed';
  assigned_team_id?: string;
  assigned_agent?: string;
  priority?: 'critical' | 'high' | 'medium' | 'low';
  resolution?: string;
  internal_notes?: string;
}

export interface CommentResponse {
  id: string;
  content: string;
  author_type: 'customer' | 'agent';
  author_name?: string;
  is_internal?: boolean;
  created_at: string;
}

export interface TicketResponse {
  id: string;
  ticket_number: string;
  requester_email: string;
  requester_phone?: string;
  title: string;
  description?: string;
  status: 'submitted' | 'acknowledged' | 'in_progress' | 'waiting_for_info' | 'resolved' | 'closed';
  impact: 'single_user' | 'department' | 'organization' | 'revenue';
  urgency: 'critical' | 'high' | 'medium' | 'low';
  priority?: 'critical' | 'high' | 'medium' | 'low';
  category?: 'technical' | 'billing' | 'account' | 'other';
  subcategory?: string;
  assigned_team_id?: string;
  assigned_team_name?: string;
  assigned_agent?: string;
  sla_due_at?: string;
  resolution?: string;
  comments?: CommentResponse[];
  created_at: string;
  updated_at: string;
}

export interface TicketListParams {
  status?: string[];
  category?: string[];
  priority?: string[];
  assigned_team?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface TicketListResponse {
  items: TicketResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface CommentCreateRequest {
  content: string;
  author_type: 'customer' | 'agent';
  author_name?: string;
  is_internal?: boolean;
}

export interface EscalationRequest {
  reason: 'sla_breach' | 'complexity' | 'customer_request' | 'security_issue';
  handoff_notes: string;
  target_level?: 1 | 2 | 3;
}

export interface TeamCreateRequest {
  name: string;
  category: 'technical' | 'billing' | 'account' | 'general';
  capacity: number;
  coverage_hours?: '24x7' | 'business_hours';
  escalation_level?: 1 | 2 | 3;
}

export interface TeamUpdateRequest {
  name?: string;
  capacity?: number;
  coverage_hours?: '24x7' | 'business_hours';
  escalation_level?: 1 | 2 | 3;
}

export interface TeamResponse {
  id: string;
  name: string;
  category: 'technical' | 'billing' | 'account' | 'general';
  capacity: number;
  current_workload?: number;
  coverage_hours?: '24x7' | 'business_hours';
  escalation_level?: 1 | 2 | 3;
  created_at: string;
  updated_at: string;
}

export interface AnalyticsParams {
  start_date?: string;
  end_date?: string;
  team_id?: string;
}

export interface AnalyticsResponse {
  sla_compliance: number;
  avg_resolution_time: number;
  ticket_volume: number;
  first_contact_resolution: number;
  csat_score?: number;
  escalation_rate?: number;
  category_breakdown?: Record<string, number>;
  team_performance?: {
    team_name?: string;
    tickets_handled?: number;
    avg_resolution?: number;
  }[];
}

export const STATUS_OPTIONS = ['submitted', 'acknowledged', 'in_progress', 'waiting_for_info', 'resolved', 'closed'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const CATEGORY_OPTIONS = ['technical', 'billing', 'account', 'other'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];

export const PRIORITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const IMPACT_OPTIONS = ['single_user', 'department', 'organization', 'revenue'] as const;
export type Impact = typeof IMPACT_OPTIONS[number];

export const URGENCY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type Urgency = typeof URGENCY_OPTIONS[number];

export const AUTHOR_TYPE_OPTIONS = ['customer', 'agent'] as const;
export type AuthorType = typeof AUTHOR_TYPE_OPTIONS[number];

export const ESCALATION_REASON_OPTIONS = ['sla_breach', 'complexity', 'customer_request', 'security_issue'] as const;
export type EscalationReason = typeof ESCALATION_REASON_OPTIONS[number];

export const TEAM_CATEGORY_OPTIONS = ['technical', 'billing', 'account', 'general'] as const;
export type TeamCategory = typeof TEAM_CATEGORY_OPTIONS[number];

export const COVERAGE_HOURS_OPTIONS = ['24x7', 'business_hours'] as const;
export type CoverageHours = typeof COVERAGE_HOURS_OPTIONS[number];

export const ESCALATION_LEVEL_OPTIONS = [1, 2, 3] as const;
export type EscalationLevel = typeof ESCALATION_LEVEL_OPTIONS[number];