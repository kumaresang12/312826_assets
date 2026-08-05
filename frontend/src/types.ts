export const STATUS_OPTIONS = ['new', 'assigned', 'in_progress', 'pending_customer', 'pending_internal', 'escalated', 'resolved', 'closed', 'reopened'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['p1', 'p2', 'p3', 'p4'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const CATEGORY_OPTIONS = ['technical_issues', 'account_billing', 'access_security', 'feature_requests', 'how_to_training', 'data_content', 'outage_incident'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];
export const CHANNEL_OPTIONS = ['email', 'web_portal', 'live_chat', 'phone', 'slack', 'api'] as const;
export type Channel = typeof CHANNEL_OPTIONS[number];
export const TIER_OPTIONS = ['l1', 'l2', 'l3'] as const;
export type Tier = typeof TIER_OPTIONS[number];
export const TEAM_OPTIONS = ['general_support', 'technical', 'billing', 'security', 'data_ops', 'product'] as const;
export type Team = typeof TEAM_OPTIONS[number];
export interface TicketResponse {
  id: string;
  ticket_number: string;
  subject: string;
  description: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  channel: Channel;
  status: Status;
  category: Category | null;
  priority: Priority;
  support_tier: Tier;
  assigned_agent_id: string | null;
  assigned_agent_name: string | null;
  tags: string[];
  resolution_notes: string | null;
  sla_response_at: string | null;
  sla_resolution_at: string | null;
  first_response_at: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface TicketCreate {
  subject: string;
  description: string;
  customer_name: string;
  customer_email: string;
  customer_phone?: string | null;
  channel: Channel;
  category?: Category | null;
  priority?: Priority | null;
}
export interface TicketUpdate {
  subject?: string;
  description?: string;
  status?: Status;
  category?: Category;
  priority?: Priority;
  tags?: string[];
}
export interface TicketListParams {
  search?: string;
  status?: Status;
  priority?: Priority;
  category?: Category;
  assigned_agent_id?: string;
  sort_by?: 'created_at' | 'priority' | 'sla_breach_at' | 'updated_at';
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
}
export interface AgentResponse {
  id: string;
  name: string;
  email: string;
  tier: Tier;
  team: Team;
  max_tickets: number;
  current_tickets: number;
  skills: string[];
  is_available: boolean;
  created_at: string;
  updated_at: string;
}
export interface AgentCreate {
  name: string;
  email: string;
  tier: Tier;
  team: Team;
  max_tickets?: number;
  skills?: string[];
}
export interface AgentUpdate {
  name?: string;
  tier?: Tier;
  team?: Team;
  max_tickets?: number;
  skills?: string[];
  is_available?: boolean;
}
export interface AgentListParams {
  search?: string;
  tier?: Tier;
  team?: Team;
  is_available?: boolean;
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
export interface DashboardStats {
  total_open_tickets: number;
  tickets_by_status: Record<string, number>;
  tickets_by_priority: Record<string, number>;
  sla_at_risk_count: number;
  avg_response_time_hours: number;
  avg_resolution_time_hours: number;
  tickets_resolved_today: number;
  tickets_created_today: number;
}
export interface AssignRequest {
  agent_id: string;
}
export interface EscalateRequest {
  reason: string;
}
export interface ResolveRequest {
  resolution_notes: string;
}