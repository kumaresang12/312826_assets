export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface TicketCreateRequest {
  title: string;
  description: string;
  customer_id: string;
  priority: 'p1' | 'p2' | 'p3' | 'p4';
  category: string;
  subcategory?: string;
  channel?: 'email' | 'chat' | 'phone' | 'social_media' | 'api' | 'portal';
  contact_email?: string;
  contact_phone?: string;
}

export interface TicketUpdateRequest {
  title?: string;
  description?: string;
  priority?: 'p1' | 'p2' | 'p3' | 'p4';
  category?: string;
  subcategory?: string;
  status?: 'new' | 'open' | 'in_progress' | 'waiting' | 'resolved' | 'closed';
  assigned_to?: string | null;
  tags?: string[];
}

export interface TicketResponse {
  id: string;
  ticket_number: string;
  title: string;
  description: string;
  status: 'new' | 'open' | 'in_progress' | 'waiting' | 'resolved' | 'closed';
  priority: 'p1' | 'p2' | 'p3' | 'p4';
  category: string;
  subcategory?: string;
  customer_id: string;
  customer_name: string;
  customer_tier: 'enterprise' | 'premium' | 'standard' | 'trial';
  assigned_to: string | null;
  assigned_agent_name: string | null;
  channel: 'email' | 'chat' | 'phone' | 'social_media' | 'api' | 'portal';
  contact_email?: string;
  contact_phone?: string;
  sla_due_at: string | null;
  sla_breached: boolean;
  resolution_category: 'self_service' | 'technical_fix' | 'billing_adjustment' | 'escalation' | 'other' | null;
  resolution_notes: string | null;
  resolved_at: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface TicketListParams {
  status?: 'new' | 'open' | 'in_progress' | 'waiting' | 'resolved' | 'closed';
  priority?: 'p1' | 'p2' | 'p3' | 'p4';
  category?: string;
  assigned_to?: string;
  customer_tier?: 'enterprise' | 'premium' | 'standard' | 'trial';
  search?: string;
  sort_by?: 'created_at' | 'priority' | 'sla_due_at' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface TicketListResponse {
  tickets: TicketResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AgentCreateRequest {
  name: string;
  email: string;
  phone?: string;
  skills?: string[];
  max_concurrent_tickets?: number;
}

export interface AgentUpdateRequest {
  name?: string;
  phone?: string;
  skills?: string[];
  max_concurrent_tickets?: number;
  status?: 'active' | 'inactive';
}

export interface AgentResponse {
  id: string;
  name: string;
  email: string;
  phone?: string;
  status: 'active' | 'inactive';
  skills: string[];
  max_concurrent_tickets: number;
  current_ticket_count: number;
  last_active_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AgentListParams {
  status?: 'active' | 'inactive';
  skill?: string;
  search?: string;
  sort_by?: 'name' | 'created_at' | 'last_active_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface AgentListResponse {
  agents: AgentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CustomerCreateRequest {
  name: string;
  email: string;
  company?: string;
  tier: 'enterprise' | 'premium' | 'standard' | 'trial';
  phone?: string;
}

export interface CustomerUpdateRequest {
  name?: string;
  company?: string;
  tier?: 'enterprise' | 'premium' | 'standard' | 'trial';
  phone?: string;
  status?: 'active' | 'inactive' | 'churned';
}

export interface CustomerResponse {
  id: string;
  name: string;
  email: string;
  company?: string;
  tier: 'enterprise' | 'premium' | 'standard' | 'trial';
  status: 'active' | 'inactive' | 'churned';
  phone?: string;
  total_tickets: number;
  open_tickets: number;
  created_at: string;
  updated_at: string;
}

export interface CustomerListParams {
  tier?: 'enterprise' | 'premium' | 'standard' | 'trial';
  status?: 'active' | 'inactive' | 'churned';
  search?: string;
  sort_by?: 'name' | 'created_at' | 'tier';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface CustomerListResponse {
  customers: CustomerResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TierSLAMetrics {
  total_tickets: number;
  sla_met: number;
  sla_breached: number;
  compliance_rate: number;
}

export interface AnalyticsResponse {
  summary: {
    total_tickets: number;
    open_tickets: number;
    resolved_tickets: number;
    avg_resolution_time_hours: number;
    sla_compliance_rate: number;
  };
  sla_metrics: {
    enterprise: TierSLAMetrics;
    premium: TierSLAMetrics;
    standard: TierSLAMetrics;
    trial: TierSLAMetrics;
  };
  agent_performance: Array<{
    agent_id: string;
    agent_name: string;
    tickets_handled: number;
    avg_resolution_hours: number;
    sla_compliance_rate: number;
  }>;
  ticket_volumes: Array<{
    date: string;
    created: number;
    resolved: number;
    p1: number;
    p2: number;
    p3: number;
    p4: number;
  }>;
}

export const STATUS_OPTIONS = ['new', 'open', 'in_progress', 'waiting', 'resolved', 'closed'] as const;
export type TicketStatus = typeof STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['p1', 'p2', 'p3', 'p4'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const CUSTOMER_TIER_OPTIONS = ['enterprise', 'premium', 'standard', 'trial'] as const;
export type CustomerTier = typeof CUSTOMER_TIER_OPTIONS[number];

export const CHANNEL_OPTIONS = ['email', 'chat', 'phone', 'social_media', 'api', 'portal'] as const;
export type Channel = typeof CHANNEL_OPTIONS[number];

export const AGENT_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];

export const CUSTOMER_STATUS_OPTIONS = ['active', 'inactive', 'churned'] as const;
export type CustomerStatus = typeof CUSTOMER_STATUS_OPTIONS[number];

export const RESOLUTION_CATEGORY_OPTIONS = ['self_service', 'technical_fix', 'billing_adjustment', 'escalation', 'other'] as const;
export type ResolutionCategory = typeof RESOLUTION_CATEGORY_OPTIONS[number];