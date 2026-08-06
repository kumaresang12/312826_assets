export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface TicketCreateRequest {
  subject: string;
  description: string;
  customer_email: string;
  customer_name?: string;
  priority: 'P1' | 'P2' | 'P3' | 'P4';
  customer_tier: 'ENTERPRISE' | 'PREMIUM' | 'STANDARD' | 'FREE';
  category?: 'TECHNICAL' | 'BILLING' | 'GENERAL' | 'ONBOARDING';
  source?: 'EMAIL' | 'WEB_FORM' | 'CHAT' | 'PHONE' | 'API';
}

export interface TicketUpdateRequest {
  status?: 'NEW' | 'OPEN' | 'IN_PROGRESS' | 'PENDING_CUSTOMER_RESPONSE' | 'ESCALATED' | 'RESOLVED' | 'CLOSED';
  priority?: 'P1' | 'P2' | 'P3' | 'P4';
  assigned_agent_id?: string | null;
  resolution_notes?: string;
}

export interface TicketResponse {
  id: string;
  ticket_number: string;
  subject: string;
  description: string;
  customer_email: string;
  customer_name: string | null;
  status: 'NEW' | 'OPEN' | 'IN_PROGRESS' | 'PENDING_CUSTOMER_RESPONSE' | 'ESCALATED' | 'RESOLVED' | 'CLOSED';
  priority: 'P1' | 'P2' | 'P3' | 'P4';
  customer_tier: 'ENTERPRISE' | 'PREMIUM' | 'STANDARD' | 'FREE';
  category: 'TECHNICAL' | 'BILLING' | 'GENERAL' | 'ONBOARDING';
  source: 'EMAIL' | 'WEB_FORM' | 'CHAT' | 'PHONE' | 'API';
  assigned_agent_id: string | null;
  assigned_agent_name: string | null;
  tier: 'L1' | 'L2' | 'L3' | null;
  resolution_notes: string | null;
  sla_breach_at: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface AgentCreateRequest {
  name: string;
  email: string;
  tier: 'L1' | 'L2' | 'L3';
  specialties?: ('TECHNICAL' | 'BILLING' | 'GENERAL' | 'ONBOARDING')[];
}

export interface AgentUpdateRequest {
  name?: string;
  status?: 'AVAILABLE' | 'BUSY' | 'OFFLINE';
  tier?: 'L1' | 'L2' | 'L3';
  specialties?: ('TECHNICAL' | 'BILLING' | 'GENERAL' | 'ONBOARDING')[];
}

export interface AgentResponse {
  id: string;
  name: string;
  email: string;
  tier: 'L1' | 'L2' | 'L3';
  status: 'AVAILABLE' | 'BUSY' | 'OFFLINE';
  specialties: ('TECHNICAL' | 'BILLING' | 'GENERAL' | 'ONBOARDING')[];
  active_tickets: number;
  created_at: string;
  updated_at: string;
}

export interface DashboardStatsResponse {
  total_tickets: number;
  new_tickets: number;
  in_progress_tickets: number;
  overdue_tickets: number;
  avg_response_time_hours: number;
  sla_compliance_rate: number;
  tickets_by_priority?: {
    P1?: number;
    P2?: number;
    P3?: number;
    P4?: number;
  };
}

export interface SlaStatusResponse {
  ticket_id: string;
  ticket_number: string;
  priority: 'P1' | 'P2' | 'P3' | 'P4';
  time_remaining_minutes: number;
  is_breach_risk: boolean;
  customer_name: string | null;
}

export interface TicketListParams {
  status?: string[];
  priority?: string[];
  assigned_agent_id?: string;
  customer_tier?: string[];
  search?: string;
  page?: number;
  page_size?: number;
}

export interface TicketListResponse {
  items: TicketResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AgentListParams {
  tier?: string[];
  status?: string[];
}

export interface DashboardStatsParams {
  period?: 'today' | 'week' | 'month';
}

export const STATUS_OPTIONS = ['NEW', 'OPEN', 'IN_PROGRESS', 'PENDING_CUSTOMER_RESPONSE', 'ESCALATED', 'RESOLVED', 'CLOSED'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['P1', 'P2', 'P3', 'P4'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const CUSTOMER_TIER_OPTIONS = ['ENTERPRISE', 'PREMIUM', 'STANDARD', 'FREE'] as const;
export type CustomerTier = typeof CUSTOMER_TIER_OPTIONS[number];

export const CATEGORY_OPTIONS = ['TECHNICAL', 'BILLING', 'GENERAL', 'ONBOARDING'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];

export const SOURCE_OPTIONS = ['EMAIL', 'WEB_FORM', 'CHAT', 'PHONE', 'API'] as const;
export type Source = typeof SOURCE_OPTIONS[number];

export const AGENT_TIER_OPTIONS = ['L1', 'L2', 'L3'] as const;
export type AgentTier = typeof AGENT_TIER_OPTIONS[number];

export const AGENT_STATUS_OPTIONS = ['AVAILABLE', 'BUSY', 'OFFLINE'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];

export const ESCALATION_TIER_OPTIONS = ['L2', 'L3'] as const;
export type EscalationTier = typeof ESCALATION_TIER_OPTIONS[number];

export const PERIOD_OPTIONS = ['today', 'week', 'month'] as const;
export type Period = typeof PERIOD_OPTIONS[number];