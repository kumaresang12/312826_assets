export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface Dashboard {
  id: string;
  name: string;
  description: string | null;
  type: DashboardType;
  region: string;
  status: DashboardStatus;
  config: Record<string, unknown> | null;
  last_updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface DashboardCreate {
  name: string;
  description: string | null;
  type: DashboardType;
  region: string;
  config: Record<string, unknown> | null;
}

export interface DashboardUpdate {
  name?: string;
  description?: string | null;
  status?: DashboardStatus;
  config?: Record<string, unknown> | null;
  last_updated_by?: string | null;
}

export interface DashboardListParams {
  type?: DashboardType;
  region?: string;
  page?: number;
  page_size?: number;
}

export interface DashboardListResponse {
  data: Dashboard[];
  total: number;
  page: number;
  page_size: number;
}

export interface Incident {
  id: string;
  incident_number: string;
  title: string;
  description: string | null;
  severity: IncidentSeverity;
  status: IncidentStatus;
  system: string;
  assignee: string | null;
  reporter: string | null;
  resolution_notes: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface IncidentCreate {
  title: string;
  description: string | null;
  severity: IncidentSeverity;
  system: string;
  assignee: string | null;
  reporter: string | null;
}

export interface IncidentUpdate {
  title?: string;
  description?: string | null;
  severity?: IncidentSeverity;
  status?: IncidentStatus;
  assignee?: string | null;
  resolution_notes?: string | null;
}

export interface IncidentListParams {
  severity?: IncidentSeverity[];
  status?: IncidentStatus;
  system?: string;
  assignee?: string;
  created_after?: string;
  sort_by?: 'created_at' | 'severity' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface IncidentListResponse {
  data: Incident[];
  total: number;
  page: number;
  page_size: number;
}

export interface Agent {
  id: string;
  name: string;
  description: string | null;
  type: AgentType;
  status: AgentStatus;
  region: string;
  configuration: Record<string, unknown> | null;
  last_execution: string | null;
  execution_count: number;
  success_rate: number | null;
  created_at: string;
  updated_at: string;
}

export interface AgentCreate {
  name: string;
  description: string | null;
  type: AgentType;
  region: string;
  configuration: Record<string, unknown> | null;
}

export interface AgentUpdate {
  name?: string;
  description?: string | null;
  status?: AgentStatus;
  configuration?: Record<string, unknown> | null;
}

export interface AgentListParams {
  type?: AgentType;
  status?: AgentStatus[];
  region?: string;
  page?: number;
  page_size?: number;
}

export interface AgentListResponse {
  data: Agent[];
  total: number;
  page: number;
  page_size: number;
}

export const DASHBOARD_TYPE_OPTIONS = ['supply_chain', 'production', 'financial', 'system_health', 'compliance'] as const;
export type DashboardType = typeof DASHBOARD_TYPE_OPTIONS[number];

export const DASHBOARD_STATUS_OPTIONS = ['active', 'inactive', 'maintenance'] as const;
export type DashboardStatus = typeof DASHBOARD_STATUS_OPTIONS[number];

export const INCIDENT_SEVERITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type IncidentSeverity = typeof INCIDENT_SEVERITY_OPTIONS[number];

export const INCIDENT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type IncidentStatus = typeof INCIDENT_STATUS_OPTIONS[number];

export const AGENT_TYPE_OPTIONS = ['supply_chain', 'production', 'financial', 'system_health', 'compliance'] as const;
export type AgentType = typeof AGENT_TYPE_OPTIONS[number];

export const AGENT_STATUS_OPTIONS = ['active', 'inactive', 'error'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];