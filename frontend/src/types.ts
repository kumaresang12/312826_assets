export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export const STATUS_OPTIONS = ['open', 'in_progress', 'waiting_customer', 'resolved', 'closed'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['P1', 'P2', 'P3', 'P4'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const CATEGORY_OPTIONS = ['billing_payments', 'account_management', 'technical_issues', 'service_interruption', 'compliance_security', 'onboarding_training', 'feature_requests', 'general_inquiry'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];

export const TIER_OPTIONS = ['T1', 'T2', 'T3'] as const;
export type Tier = typeof TIER_OPTIONS[number];

export const CHANNEL_OPTIONS = ['phone', 'email', 'web_portal'] as const;
export type Channel = typeof CHANNEL_OPTIONS[number];

export const CUSTOMER_TIER_OPTIONS = ['basic', 'premium', 'enterprise'] as const;
export type CustomerTier = typeof CUSTOMER_TIER_OPTIONS[number];

export const SORT_BY_OPTIONS = ['created_at', 'updated_at', 'priority', 'sla_due_at'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export const ESCALATION_TIER_OPTIONS = ['T2', 'T3'] as const;
export type EscalationTier = typeof ESCALATION_TIER_OPTIONS[number];

export interface TicketCreateRequest {
  title: string;
  description: string;
  customer_id: string;
  category: Category;
  priority: Priority;
  channel: Channel;
  phone_number?: string;
  email_address?: string;
}

export interface TicketUpdateRequest {
  title?: string;
  description?: string;
  status?: Status;
  priority?: Priority;
  resolution_notes?: string;
  internal_notes?: string;
}

export interface TicketResponse {
  id: string;
  ticket_number: string;
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  category: Category;
  channel: Channel;
  customer_id: string;
  assigned_to: string | null;
  tier: Tier;
  sla_response_due: string | null;
  sla_resolution_due: string | null;
  sla_breached: boolean;
  resolution_notes: string | null;
  internal_notes: string | null;
  phone_number: string | null;
  email_address: string | null;
  created_at: string;
  updated_at: string;
}

export interface TicketListParams {
  status?: string[];
  priority?: string[];
  category?: string;
  tier?: string;
  assigned_to?: string;
  customer_id?: string;
  sla_breached?: boolean;
  search?: string;
  sort_by?: SortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}

export interface TicketListResponse {
  tickets: TicketResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AgentCreateRequest {
  name: string;
  email: string;
  tier: Tier;
  team: string;
  skills: Category[];
  max_capacity?: number;
  is_available?: boolean;
}

export interface AgentUpdateRequest {
  name?: string;
  email?: string;
  tier?: Tier;
  team?: string;
  skills?: Category[];
  max_capacity?: number;
  is_available?: boolean;
}

export interface AgentResponse {
  id: string;
  name: string;
  email: string;
  tier: Tier;
  team: string;
  skills: Category[];
  max_capacity: number;
  current_tickets: number;
  is_available: boolean;
  created_at: string;
  updated_at: string;
}

export interface AgentListParams {
  tier?: string;
  team?: string;
  available?: boolean;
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
  phone?: string;
  company?: string;
  tier: CustomerTier;
  account_manager_id?: string | null;
}

export interface CustomerUpdateRequest {
  name?: string;
  email?: string;
  phone?: string;
  company?: string;
  tier?: CustomerTier;
  account_manager_id?: string | null;
}

export interface CustomerResponse {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  tier: CustomerTier;
  account_manager_id: string | null;
  total_tickets: number;
  created_at: string;
  updated_at: string;
}

export interface CustomerListParams {
  tier?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface CustomerListResponse {
  customers: CustomerResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AssignTicketRequest {
  agent_id: string;
}

export interface EscalateTicketRequest {
  reason: string;
  target_tier?: EscalationTier;
}