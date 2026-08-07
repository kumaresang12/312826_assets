export const TICKET_STATUS_OPTIONS = ['new', 'open', 'in_progress', 'waiting_on_customer', 'escalated', 'resolved', 'closed'] as const;
export type TicketStatus = typeof TICKET_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['p1', 'p2', 'p3', 'p4'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const SOURCE_CHANNEL_OPTIONS = ['web', 'email', 'phone', 'mobile'] as const;
export type SourceChannel = typeof SOURCE_CHANNEL_OPTIONS[number];
export const SLA_STATUS_OPTIONS = ['on_track', 'warning', 'critical', 'breached'] as const;
export type SlaStatus = typeof SLA_STATUS_OPTIONS[number];
export const RESOLUTION_CATEGORY_OPTIONS = ['bug_fix', 'configuration', 'user_education', 'feature_request', 'duplicate', 'cannot_reproduce', 'third_party_issue'] as const;
export type ResolutionCategory = typeof RESOLUTION_CATEGORY_OPTIONS[number];
export const AGENT_TIER_OPTIONS = ['t1', 't2', 't3'] as const;
export type AgentTier = typeof AGENT_TIER_OPTIONS[number];
export const CUSTOMER_TIER_OPTIONS = ['basic', 'premium'] as const;
export type CustomerTier = typeof CUSTOMER_TIER_OPTIONS[number];
export interface TicketResponse {
  id: string;
  ticket_number: string;
  subject: string;
  description: string;
  status: TicketStatus;
  priority: Priority;
  source_channel: SourceChannel;
  customer_id: string;
  customer_name: string;
  assigned_agent_id: string | null;
  assigned_agent_name: string | null;
  category_id: string;
  category_name: string;
  sla_due_at: string | null;
  sla_status: SlaStatus;
  resolution_summary: string | null;
  resolution_category: ResolutionCategory | null;
  resolved_at: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface TicketCreate {
  subject: string;
  description: string;
  customer_id: string;
  category_id: string;
  priority?: Priority;
  source_channel?: SourceChannel;
}
export interface TicketUpdate {
  subject?: string;
  description?: string;
  category_id?: string;
  priority?: Priority;
}
export interface TicketListParams {
  search?: string;
  status?: TicketStatus;
  priority?: Priority;
  assigned_agent_id?: string;
  customer_id?: string;
  category_id?: string;
  sort_by?: 'created_at' | 'updated_at' | 'priority' | 'sla_due_at';
  order?: 'asc' | 'desc';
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
export interface CommentResponse {
  id: string;
  ticket_id: string;
  content: string;
  author_name: string;
  is_internal: boolean;
  created_at: string;
}
export interface CommentCreate {
  content: string;
  author_name: string;
  is_internal?: boolean;
}
export interface CommentListResponse {
  items: CommentResponse[];
  total: number;
}
export interface AgentResponse {
  id: string;
  name: string;
  email: string;
  tier: AgentTier;
  skills: string[];
  max_queue_size: number;
  current_queue_count: number;
  is_available: boolean;
  created_at: string;
  updated_at: string;
}
export interface AgentCreate {
  name: string;
  email: string;
  tier: AgentTier;
  skills?: string[];
  max_queue_size?: number;
  is_available?: boolean;
}
export interface AgentUpdate {
  name?: string;
  email?: string;
  tier?: AgentTier;
  skills?: string[];
  max_queue_size?: number;
  is_available?: boolean;
}
export interface AgentListParams {
  search?: string;
  tier?: AgentTier;
  is_available?: boolean;
  sort_by?: 'name' | 'created_at' | 'current_queue_count';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AgentListResponse {
  items: AgentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface CustomerResponse {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  tier: CustomerTier;
  total_tickets: number;
  created_at: string;
  updated_at: string;
}
export interface CustomerCreate {
  name: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  tier?: CustomerTier;
}
export interface CustomerUpdate {
  name?: string;
  email?: string;
  phone?: string | null;
  company?: string | null;
  tier?: CustomerTier;
}
export interface CustomerListParams {
  search?: string;
  tier?: CustomerTier;
  sort_by?: 'name' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface CustomerListResponse {
  items: CustomerResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface CategoryResponse {
  id: string;
  name: string;
  description: string | null;
  level: number;
  parent_id: string | null;
  parent_name: string | null;
  default_priority: Priority | null;
  created_at: string;
  updated_at: string;
}
export interface CategoryCreate {
  name: string;
  description?: string;
  level: number;
  parent_id?: string | null;
  default_priority?: Priority;
}
export interface CategoryUpdate {
  name?: string;
  description?: string;
  default_priority?: Priority;
}
export interface CategoryListParams {
  parent_id?: string;
  level?: number;
}
export interface CategoryListResponse {
  items: CategoryResponse[];
  total: number;
}
export interface DashboardStats {
  total_tickets: number;
  open_tickets: number;
  tickets_by_priority: {
    p1: number;
    p2: number;
    p3: number;
    p4: number;
  };
  tickets_by_status: {
    new: number;
    open: number;
    in_progress: number;
    waiting_on_customer: number;
    escalated: number;
    resolved: number;
    closed: number;
  };
  sla_compliance_rate: number;
  avg_resolution_hours: number;
  available_agents: number;
  total_agents: number;
}