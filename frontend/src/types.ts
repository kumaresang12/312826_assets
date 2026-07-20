export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface TicketRequest {
  title: string;
  description: string;
  category: TicketCategory;
  priority: Priority;
  customer_name?: string;
  customer_email: string;
}

export interface TicketUpdateRequest {
  title?: string;
  description?: string;
  category?: TicketCategory;
  priority?: Priority;
  status?: TicketStatus;
  resolution?: string;
  assigned_to?: string | null;
}

export interface TicketResponse {
  id: string;
  ticket_number: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: Priority;
  status: TicketStatus;
  customer_name: string;
  customer_email: string;
  resolution: string | null;
  assigned_to: string | null;
  assigned_agent_name: string | null;
  sla_deadline: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface TicketsListResponse {
  tickets: TicketResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TicketListParams {
  category?: TicketCategory;
  status?: TicketStatus;
  priority?: Priority[];
  assigned_to?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface AgentRequest {
  name: string;
  email: string;
  category: TicketCategory;
  tier: number;
}

export interface AgentUpdateRequest {
  name?: string;
  category?: TicketCategory;
  tier?: number;
  status?: AgentStatus;
}

export interface AgentResponse {
  id: string;
  name: string;
  email: string;
  category: TicketCategory;
  tier: number;
  status: AgentStatus;
  active_tickets: number;
  created_at: string;
  updated_at: string;
}

export interface AgentsListResponse {
  agents: AgentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface AgentListParams {
  status?: AgentStatus;
  category?: TicketCategory;
  tier?: number[];
  page?: number;
  page_size?: number;
}

export interface KnowledgeArticleRequest {
  title: string;
  content: string;
  category: TicketCategory;
  tags?: string[];
  status?: ArticleStatus;
}

export interface KnowledgeArticleUpdateRequest {
  title?: string;
  content?: string;
  category?: TicketCategory;
  tags?: string[];
  status?: ArticleStatus;
}

export interface KnowledgeArticleResponse {
  id: string;
  title: string;
  content: string;
  category: TicketCategory;
  tags: string[];
  status: ArticleStatus;
  view_count: number;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeArticlesListResponse {
  articles: KnowledgeArticleResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface KnowledgeArticleListParams {
  search?: string;
  category?: TicketCategory;
  status?: ArticleStatus;
  page?: number;
  page_size?: number;
}

export interface DashboardStatsResponse {
  total_tickets: number;
  open_tickets: number;
  overdue_tickets: number;
  avg_resolution_time_hours: number;
  sla_compliance_rate: number;
  tickets_by_category: {
    Technical?: number;
    Billing?: number;
    Account?: number;
  };
  tickets_by_status: Record<string, number>;
  agent_utilization: number;
}

export interface AssignTicketRequest {
  agent_id: string;
}

export const TICKET_CATEGORY_OPTIONS = ['Technical', 'Billing', 'Account'] as const;
export type TicketCategory = typeof TICKET_CATEGORY_OPTIONS[number];

export const PRIORITY_OPTIONS = ['P1', 'P2', 'P3', 'P4'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const TICKET_STATUS_OPTIONS = ['CREATED', 'SUBMITTED', 'ASSIGNED', 'IN_PROGRESS', 'ON_HOLD', 'RESOLVED', 'CLOSED', 'REJECTED'] as const;
export type TicketStatus = typeof TICKET_STATUS_OPTIONS[number];

export const AGENT_STATUS_OPTIONS = ['AVAILABLE', 'BUSY', 'OFFLINE'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];

export const ARTICLE_STATUS_OPTIONS = ['DRAFT', 'PUBLISHED', 'ARCHIVED'] as const;
export type ArticleStatus = typeof ARTICLE_STATUS_OPTIONS[number];