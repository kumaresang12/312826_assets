export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface TicketRequest {
  customer_id: string;
  category: TicketCategory;
  description: string;
  priority: Priority;
  channel: Channel;
  subject?: string;
}

export interface TicketUpdateRequest {
  status?: TicketStatus;
  agent_id?: string | null;
  priority?: Priority;
  resolution_notes?: string | null;
  internal_notes?: string | null;
}

export interface TicketResponse {
  id: string;
  ticket_number: string;
  customer_id: string;
  agent_id: string | null;
  status: TicketStatus;
  priority: Priority;
  category: TicketCategory;
  subject: string;
  description: string;
  channel: Channel;
  resolution_notes: string | null;
  internal_notes: string | null;
  sla_due_at: string | null;
  sla_met: boolean | null;
  csat_score: number | null;
  customer_name: string;
  agent_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface AgentRequest {
  name: string;
  email: string;
  status: AgentStatus;
  max_concurrent_tickets?: number;
  skills?: SkillCategory[];
}

export interface AgentUpdateRequest {
  name?: string;
  email?: string;
  status?: AgentStatus;
  max_concurrent_tickets?: number;
  skills?: SkillCategory[];
}

export interface AgentResponse {
  id: string;
  name: string;
  email: string;
  status: AgentStatus;
  max_concurrent_tickets: number;
  active_tickets: number;
  skills: SkillCategory[];
  avg_handle_time: number | null;
  csat_score: number | null;
  created_at: string;
  updated_at: string;
}

export interface CustomerRequest {
  name: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  preferred_channel?: Channel | null;
}

export interface CustomerUpdateRequest {
  name?: string;
  email?: string;
  phone?: string | null;
  company?: string | null;
  preferred_channel?: Channel | null;
}

export interface CustomerResponse {
  id: string;
  customer_number: string;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  preferred_channel: Channel | null;
  total_tickets: number;
  avg_csat: number | null;
  created_at: string;
  updated_at: string;
}

export interface DashboardStatsResponse {
  total_tickets: number;
  open_tickets: number;
  resolved_tickets: number;
  sla_compliance: number;
  avg_csat: number | null;
  avg_response_time: number | null;
  agents_online: number;
  agents_available: number;
  tickets_by_category: Record<string, number>;
  tickets_by_priority: Record<string, number>;
}

export interface TicketListResponse {
  tickets: TicketResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AgentListResponse {
  agents: AgentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CustomerListResponse {
  customers: CustomerResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TicketListParams {
  status?: TicketStatus;
  priority?: Priority;
  category?: TicketCategory;
  agent_id?: string;
  search?: string;
  sort_by?: 'created_at' | 'priority' | 'sla_due_at' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface AgentListParams {
  status?: AgentStatus;
  skill_category?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface CustomerListParams {
  search?: string;
  page?: number;
  page_size?: number;
}

export interface DashboardParams {
  period?: 'today' | 'week' | 'month';
}

export const TICKET_STATUS_OPTIONS = ['Created', 'Assigned', 'In Progress', 'Resolved', 'Escalated', 'On Hold', 'Closed'] as const;
export type TicketStatus = typeof TICKET_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['Critical', 'High', 'Medium', 'Low'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const TICKET_CATEGORY_OPTIONS = ['Technical Support', 'Billing & Account Management', 'General Inquiry', 'Product Updates & Features'] as const;
export type TicketCategory = typeof TICKET_CATEGORY_OPTIONS[number];

export const CHANNEL_OPTIONS = ['Chat', 'Email', 'Phone', 'WhatsApp'] as const;
export type Channel = typeof CHANNEL_OPTIONS[number];

export const AGENT_STATUS_OPTIONS = ['Available', 'Busy', 'Break', 'Offline'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];

export const SKILL_CATEGORY_OPTIONS = ['Technical Support', 'Billing & Account Management', 'General Inquiry', 'Product Updates & Features'] as const;
export type SkillCategory = typeof SKILL_CATEGORY_OPTIONS[number];

export const SORT_OPTIONS = ['created_at', 'priority', 'sla_due_at', 'updated_at'] as const;
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export const PERIOD_OPTIONS = ['today', 'week', 'month'] as const;