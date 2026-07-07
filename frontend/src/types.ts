export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface TicketCreateRequest {
  requester_name: string;
  requester_email: string;
  requester_phone: string;
  department: string;
  title: string;
  description: string;
  primary_category: 'hardware' | 'software' | 'network' | 'email_collaboration' | 'account_access' | 'security' | 'database' | 'mobile_devices' | 'printing' | 'other';
  secondary_category?: string;
  affected_system: string;
  impact: number;
  urgency?: 'low' | 'medium' | 'high' | 'critical';
  business_impact?: string;
  attempted_solutions?: string;
  preferred_contact?: 'email' | 'phone' | 'teams';
  location?: string;
}

export interface TicketUpdateRequest {
  status?: 'open' | 'assigned' | 'in_progress' | 'resolved' | 'closed';
  priority?: number;
  assigned_agent_id?: string | null;
  resolution_notes?: string;
}

export interface TicketResponse {
  id: string;
  ticket_number: string;
  requester_name: string;
  requester_email: string;
  requester_phone: string;
  department: string;
  title: string;
  description: string;
  primary_category: string;
  secondary_category: string | null;
  affected_system: string;
  impact: number;
  urgency: string | null;
  business_impact: string | null;
  attempted_solutions: string | null;
  preferred_contact: string | null;
  location: string | null;
  status: string;
  priority: number;
  assigned_agent_id: string | null;
  assigned_agent_name: string | null;
  resolution_notes: string | null;
  sla_deadline: string | null;
  created_at: string;
  updated_at: string;
}

export interface TicketListParams {
  status?: string;
  priority?: number;
  category?: string;
  assigned_agent_id?: string;
  search?: string;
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
  team_id: string;
  level: 'junior' | 'mid' | 'senior' | 'expert';
  skills?: {
    hardware?: number;
    software?: number;
    network?: number;
    email_collaboration?: number;
    identity_access?: number;
    security?: number;
    database?: number;
    mobile?: number;
    printing?: number;
  };
}

export interface AgentUpdateRequest {
  name?: string;
  status?: 'available' | 'busy' | 'offline';
  team_id?: string;
  level?: 'junior' | 'mid' | 'senior' | 'expert';
  skills?: {
    hardware?: number;
    software?: number;
    network?: number;
    email_collaboration?: number;
    identity_access?: number;
    security?: number;
    database?: number;
    mobile?: number;
    printing?: number;
  };
}

export interface AgentResponse {
  id: string;
  name: string;
  email: string;
  status: string;
  current_workload: number;
  team_id: string;
  team_name: string;
  level: string;
  skills: object;
  created_at: string;
  updated_at: string;
}

export interface AgentListParams {
  status?: string;
  team_id?: string;
  skill?: string;
  page?: number;
  page_size?: number;
}

export interface AgentListResponse {
  agents: AgentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface CategoryResponse {
  id: string;
  name: string;
  description: string;
  subcategories: string[];
}

export interface TeamCreateRequest {
  name: string;
  description: string;
}

export interface TeamUpdateRequest {
  name?: string;
  description?: string;
}

export interface TeamResponse {
  id: string;
  name: string;
  description: string;
  agent_count: number;
  created_at: string;
  updated_at: string;
}

export const TICKET_STATUS_OPTIONS = ['open', 'assigned', 'in_progress', 'resolved', 'closed'] as const;
export type TicketStatus = typeof TICKET_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = [1, 2, 3, 4, 5] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const PRIMARY_CATEGORY_OPTIONS = ['hardware', 'software', 'network', 'email_collaboration', 'account_access', 'security', 'database', 'mobile_devices', 'printing', 'other'] as const;
export type PrimaryCategory = typeof PRIMARY_CATEGORY_OPTIONS[number];

export const URGENCY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Urgency = typeof URGENCY_OPTIONS[number];

export const PREFERRED_CONTACT_OPTIONS = ['email', 'phone', 'teams'] as const;
export type PreferredContact = typeof PREFERRED_CONTACT_OPTIONS[number];

export const AGENT_STATUS_OPTIONS = ['available', 'busy', 'offline'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];

export const AGENT_LEVEL_OPTIONS = ['junior', 'mid', 'senior', 'expert'] as const;
export type AgentLevel = typeof AGENT_LEVEL_OPTIONS[number];