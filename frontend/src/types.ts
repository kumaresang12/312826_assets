export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface CreateTicketRequest {
  account_id: string;
  customer_segment: 'enterprise' | 'mid_market' | 'smb' | 'startup' | 'partner' | 'trial';
  support_tier: 'premium' | 'professional' | 'standard' | 'community';
  category: 'technical' | 'billing' | 'account_mgmt' | 'feature_request' | 'product_question' | 'integration' | 'security' | 'other';
  subcategory?: string;
  priority: 'critical_p1' | 'high_p2' | 'medium_p3' | 'low_p4';
  title: string;
  description: string;
  contact_name: string;
  contact_email: string;
  contact_phone?: string;
  preferred_contact_method?: 'email' | 'phone' | 'portal';
}

export interface UpdateTicketRequest {
  priority?: 'critical_p1' | 'high_p2' | 'medium_p3' | 'low_p4';
  assigned_to?: string | null;
  category?: 'technical' | 'billing' | 'account_mgmt' | 'feature_request' | 'product_question' | 'integration' | 'security' | 'other';
  subcategory?: string;
  title?: string;
  description?: string;
}

export interface TicketResponse {
  id: string;
  ticket_number: string;
  account_id: string;
  customer_segment: 'enterprise' | 'mid_market' | 'smb' | 'startup' | 'partner' | 'trial';
  support_tier: 'premium' | 'professional' | 'standard' | 'community';
  category: 'technical' | 'billing' | 'account_mgmt' | 'feature_request' | 'product_question' | 'integration' | 'security' | 'other';
  subcategory: string | null;
  priority: 'critical_p1' | 'high_p2' | 'medium_p3' | 'low_p4';
  status: 'new' | 'assigned' | 'in_progress' | 'resolved' | 'closed' | 'reopened';
  title: string;
  description: string;
  contact_name: string;
  contact_email: string;
  contact_phone: string | null;
  preferred_contact_method: 'email' | 'phone' | 'portal';
  assigned_to: string | null;
  assigned_agent_name: string | null;
  sla_response_due: string;
  sla_resolution_due: string;
  sla_breach_at: string | null;
  is_overdue: boolean;
  age_hours: number;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface TicketListParams {
  status?: ('new' | 'assigned' | 'in_progress' | 'resolved' | 'closed' | 'reopened')[];
  priority?: ('critical_p1' | 'high_p2' | 'medium_p3' | 'low_p4')[];
  category?: 'technical' | 'billing' | 'account_mgmt' | 'feature_request' | 'product_question' | 'integration' | 'security' | 'other';
  segment?: ('enterprise' | 'mid_market' | 'smb' | 'startup' | 'partner' | 'trial')[];
  tier?: ('premium' | 'professional' | 'standard' | 'community')[];
  assigned_to?: string;
  search?: string;
  sort_by?: 'created_at' | 'updated_at' | 'priority' | 'sla_breach_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface TicketListResponse {
  data: TicketResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface CreateAgentRequest {
  name: string;
  email: string;
  team: string;
  status: 'active' | 'inactive' | 'on_call';
  specialties?: ('technical' | 'billing' | 'account_mgmt' | 'feature_request' | 'product_question' | 'integration' | 'security' | 'other')[];
  max_concurrent_tickets?: number;
}

export interface UpdateAgentRequest {
  name?: string;
  email?: string;
  team?: string;
  status?: 'active' | 'inactive' | 'on_call';
  specialties?: ('technical' | 'billing' | 'account_mgmt' | 'feature_request' | 'product_question' | 'integration' | 'security' | 'other')[];
  max_concurrent_tickets?: number;
}

export interface AgentResponse {
  id: string;
  name: string;
  email: string;
  team: string;
  status: 'active' | 'inactive' | 'on_call';
  specialties: ('technical' | 'billing' | 'account_mgmt' | 'feature_request' | 'product_question' | 'integration' | 'security' | 'other')[];
  max_concurrent_tickets: number;
  current_ticket_count: number;
  workload_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface AgentListParams {
  team?: string;
  status?: 'active' | 'inactive' | 'on_call';
  page?: number;
  page_size?: number;
}

export interface AgentListResponse {
  data: AgentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface WorkloadResponse {
  agent_id: string;
  current_tickets: number;
  max_tickets: number;
  workload_percentage: number;
  tickets_by_status: {
    new?: number;
    assigned?: number;
    in_progress?: number;
    resolved?: number;
  };
  avg_resolution_time_hours: number | null;
}

export interface QueueResponse {
  name: string;
  type: 'segment' | 'tier' | 'category' | 'escalation' | 'account';
  count: number;
  overdue_count: number;
  avg_wait_time_minutes: number;
}

export interface QueuesResponse {
  queues: QueueResponse[];
}

export interface TierMetrics {
  ticket_count: number;
  sla_met_percentage: number;
  avg_response_time_minutes: number;
  avg_resolution_time_hours: number;
  breach_count: number;
}

export interface SLAMetricsResponse {
  period: 'day' | 'week' | 'month';
  total_tickets: number;
  sla_met_percentage: number;
  avg_response_time_minutes: number;
  avg_resolution_time_hours: number;
  breach_count: number;
  metrics_by_tier: {
    premium?: TierMetrics;
    professional?: TierMetrics;
    standard?: TierMetrics;
    community?: TierMetrics;
  };
}

export const CUSTOMER_SEGMENT_OPTIONS = ['enterprise', 'mid_market', 'smb', 'startup', 'partner', 'trial'] as const;
export type CustomerSegment = typeof CUSTOMER_SEGMENT_OPTIONS[number];

export const SUPPORT_TIER_OPTIONS = ['premium', 'professional', 'standard', 'community'] as const;
export type SupportTier = typeof SUPPORT_TIER_OPTIONS[number];

export const CATEGORY_OPTIONS = ['technical', 'billing', 'account_mgmt', 'feature_request', 'product_question', 'integration', 'security', 'other'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];

export const PRIORITY_OPTIONS = ['critical_p1', 'high_p2', 'medium_p3', 'low_p4'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const STATUS_OPTIONS = ['new', 'assigned', 'in_progress', 'resolved', 'closed', 'reopened'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const AGENT_STATUS_OPTIONS = ['active', 'inactive', 'on_call'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];

export const CONTACT_METHOD_OPTIONS = ['email', 'phone', 'portal'] as const;
export type ContactMethod = typeof CONTACT_METHOD_OPTIONS[number];

export const PERIOD_OPTIONS = ['day', 'week', 'month'] as const;
export type Period = typeof PERIOD_OPTIONS[number];