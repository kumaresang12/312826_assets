export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export const TICKET_STATUS_OPTIONS = ['open', 'in_progress', 'pending', 'resolved', 'closed'] as const;
export type TicketStatus = typeof TICKET_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['P1', 'P2', 'P3', 'P4'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const CHANNEL_OPTIONS = ['slack', 'teams', 'whatsapp', 'email', 'web'] as const;
export type Channel = typeof CHANNEL_OPTIONS[number];

export const CUSTOMER_TIER_OPTIONS = ['basic', 'premium', 'enterprise'] as const;
export type CustomerTier = typeof CUSTOMER_TIER_OPTIONS[number];

export const SLA_STATUS_OPTIONS = ['GREEN', 'YELLOW', 'ORANGE', 'RED', 'BREACHED'] as const;
export type SLAStatusType = typeof SLA_STATUS_OPTIONS[number];

export const AGENT_STATUS_OPTIONS = ['active', 'inactive', 'busy', 'away'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];

export const AUTHOR_TYPE_OPTIONS = ['agent', 'customer', 'system'] as const;
export type AuthorType = typeof AUTHOR_TYPE_OPTIONS[number];

export const EVENT_TYPE_OPTIONS = ['created', 'assigned', 'status_changed', 'priority_changed', 'commented', 'closed'] as const;
export type EventType = typeof EVENT_TYPE_OPTIONS[number];

export interface Ticket {
  id: string;
  ticket_number: string;
  subject: string;
  description: string;
  status: TicketStatus;
  priority: Priority;
  channel: Channel;
  customer_email: string;
  customer_name: string;
  customer_tier?: CustomerTier | null;
  assigned_to?: string | null;
  assigned_agent_name?: string | null;
  team?: string | null;
  tags: string[];
  sla_status: SLAStatusType;
  response_due_at?: string | null;
  resolution_due_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface TicketDetail extends Ticket {
  comments: Comment[];
  audit_events: AuditEvent[];
}

export interface CreateTicketRequest {
  subject: string;
  description: string;
  channel: Channel;
  customer_email: string;
  customer_name: string;
  customer_tier?: CustomerTier;
  priority?: Priority;
  tags?: string[];
}

export interface UpdateTicketRequest {
  id?: string;
  subject?: string;
  description?: string;
  status?: TicketStatus;
  priority?: Priority;
  assigned_to?: string | undefined;
  team?: string;
  tags?: string[];
}

export interface Comment {
  id: string;
  ticket_id: string;
  author_name: string;
  author_type: AuthorType;
  content: string;
  is_internal: boolean;
  created_at: string;
}

export interface CreateCommentRequest {
  content: string;
  author_name: string;
  author_type: AuthorType;
  is_internal?: boolean;
}

export interface Agent {
  id: string;
  name: string;
  email: string;
  status: AgentStatus;
  team: string;
  skills: string[];
  capacity_score: number;
  current_workload: number;
  timezone?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateAgentRequest {
  name: string;
  email: string;
  team: string;
  skills: string[];
  capacity_score?: number;
  timezone?: string;
}

export interface UpdateAgentRequest {
  name?: string;
  status?: AgentStatus;
  team?: string;
  skills?: string[];
  capacity_score?: number;
  timezone?: string;
}

export interface AuditEvent {
  id: string;
  ticket_id: string;
  event_type: EventType;
  actor: string;
  details: Record<string, unknown>;
  timestamp: string;
  hash: string;
}

export interface DashboardStats {
  total_tickets: number;
  open_tickets: number;
  overdue_tickets: number;
  avg_response_time: number;
  sla_compliance: number;
  tickets_by_priority: Record<string, number>;
  tickets_by_status: Record<string, number>;
  agent_performance?: Array<{
    agent_name: string;
    tickets_resolved: number;
    avg_resolution_time: number;
  }>;
}

export interface SLAStatus {
  ticket_id: string;
  ticket_number: string;
  priority: Priority;
  status: TicketStatus;
  response_due_at?: string | null;
  resolution_due_at?: string | null;
  sla_status: SLAStatusType;
  time_remaining: number;
}

export interface TicketListParams {
  status?: TicketStatus;
  priority?: Priority[];
  assigned_to?: string;
  channel?: Channel;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface TicketListResponse {
  tickets: Ticket[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AgentListParams {
  status?: AgentStatus;
  team?: string;
  skill?: string;
  page?: number;
  page_size?: number;
}

export interface AgentListResponse {
  agents: Agent[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface SLAStatusResponse {
  tickets: SLAStatus[];
}

export interface AssignTicketRequest {
  agent_id: string;
}

export interface HealthResponse {
  status: string;
}