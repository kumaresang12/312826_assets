export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface CreateTicketRequest {
  customer_id: string;
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  impact: 'low' | 'medium' | 'high' | 'critical';
  channel?: 'phone' | 'email' | 'web' | 'chat';
  attachments?: string[] | null;
}

export interface UpdateTicketRequest {
  title?: string;
  description?: string;
  status?: 'new' | 'assigned' | 'in_progress' | 'pending_customer' | 'escalated' | 'resolved' | 'closed';
  resolution?: string | null;
  assigned_to?: string | null;
}

export interface TicketResponse {
  id: string;
  ticket_number: string;
  customer_id: string;
  customer_name: string;
  customer_tier: 'platinum' | 'gold' | 'silver' | 'bronze';
  title: string;
  description: string;
  status: 'new' | 'assigned' | 'in_progress' | 'pending_customer' | 'escalated' | 'resolved' | 'closed';
  priority: 'P1' | 'P2' | 'P3' | 'P4';
  severity: 'low' | 'medium' | 'high' | 'critical';
  impact: 'low' | 'medium' | 'high' | 'critical';
  channel: 'phone' | 'email' | 'web' | 'chat';
  assigned_to: string | null;
  assigned_agent_name: string | null;
  resolution: string | null;
  sla_breach_at: string | null;
  sla_status: 'on_track' | 'at_risk' | 'breached';
  attachments: string[] | null;
  created_at: string;
  updated_at: string;
}

export interface TicketListParams {
  status?: 'new' | 'assigned' | 'in_progress' | 'pending_customer' | 'escalated' | 'resolved' | 'closed';
  priority?: 'P1' | 'P2' | 'P3' | 'P4';
  account_tier?: 'platinum' | 'gold' | 'silver' | 'bronze';
  assigned_to?: string;
  search?: string;
  page?: number;
  page_size?: number;
  sort_by?: 'created_at' | 'updated_at' | 'priority' | 'ticket_number';
  order?: 'asc' | 'desc';
}

export interface TicketListResponse {
  tickets: TicketResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface CreateCustomerRequest {
  name: string;
  email: string;
  phone?: string | null;
  company: string;
  account_tier: 'platinum' | 'gold' | 'silver' | 'bronze';
}

export interface UpdateCustomerRequest {
  name?: string;
  email?: string;
  phone?: string | null;
  company?: string;
  account_tier?: 'platinum' | 'gold' | 'silver' | 'bronze';
}

export interface CustomerResponse {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  company: string;
  account_tier: 'platinum' | 'gold' | 'silver' | 'bronze';
  total_tickets: number;
  open_tickets: number;
  created_at: string;
  updated_at: string;
}

export interface CustomerListParams {
  account_tier?: 'platinum' | 'gold' | 'silver' | 'bronze';
  search?: string;
  page?: number;
  page_size?: number;
}

export interface CustomerListResponse {
  customers: CustomerResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface CreateAgentRequest {
  name: string;
  email: string;
  role: 'agent' | 'senior_agent' | 'team_lead' | 'manager';
  skills?: string[] | null;
}

export interface UpdateAgentRequest {
  name?: string;
  email?: string;
  role?: 'agent' | 'senior_agent' | 'team_lead' | 'manager';
  status?: 'active' | 'inactive' | 'busy';
  skills?: string[] | null;
}

export interface AgentResponse {
  id: string;
  name: string;
  email: string;
  role: 'agent' | 'senior_agent' | 'team_lead' | 'manager';
  status: 'active' | 'inactive' | 'busy';
  skills: string[] | null;
  active_tickets: number;
  total_resolved: number;
  avg_resolution_time: number | null;
  created_at: string;
  updated_at: string;
}

export interface AgentListParams {
  status?: 'active' | 'inactive' | 'busy';
  search?: string;
  page?: number;
  page_size?: number;
}

export interface AgentListResponse {
  agents: AgentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AssignTicketRequest {
  assigned_to: string;
}

export const STATUS_OPTIONS = ['new', 'assigned', 'in_progress', 'pending_customer', 'escalated', 'resolved', 'closed'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['P1', 'P2', 'P3', 'P4'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const ACCOUNT_TIER_OPTIONS = ['platinum', 'gold', 'silver', 'bronze'] as const;
export type AccountTier = typeof ACCOUNT_TIER_OPTIONS[number];

export const SEVERITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];

export const IMPACT_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Impact = typeof IMPACT_OPTIONS[number];

export const CHANNEL_OPTIONS = ['phone', 'email', 'web', 'chat'] as const;
export type Channel = typeof CHANNEL_OPTIONS[number];

export const AGENT_STATUS_OPTIONS = ['active', 'inactive', 'busy'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];

export const ROLE_OPTIONS = ['agent', 'senior_agent', 'team_lead', 'manager'] as const;
export type Role = typeof ROLE_OPTIONS[number];

export const SLA_STATUS_OPTIONS = ['on_track', 'at_risk', 'breached'] as const;
export type SlaStatus = typeof SLA_STATUS_OPTIONS[number];

export const SORT_BY_OPTIONS = ['created_at', 'updated_at', 'priority', 'ticket_number'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];