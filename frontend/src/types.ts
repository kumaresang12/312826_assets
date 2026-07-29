export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface IncidentCreate {
  title: string;
  description?: string;
  severity: 'P1' | 'P2' | 'P3' | 'P4';
  sap_domain: 'Dialog' | 'Batch' | 'Database' | 'RFC' | 'Business';
  source_system_id: string;
  assigned_to?: string | null;
  tags?: string[];
}

export interface IncidentUpdate {
  status?: 'open' | 'in_progress' | 'resolved' | 'closed';
  assigned_to?: string | null;
  resolution_notes?: string;
  tags?: string[];
}

export interface IncidentResponse {
  id: string;
  title: string;
  description?: string | null;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  severity: 'P1' | 'P2' | 'P3' | 'P4';
  sap_domain: 'Dialog' | 'Batch' | 'Database' | 'RFC' | 'Business';
  source_system_id: string;
  assigned_to?: string | null;
  confidence_score?: number | null;
  root_cause_hypothesis?: string | null;
  resolution_notes?: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
  resolved_at?: string | null;
}

export interface SapSystemCreate {
  name: string;
  system_id: string;
  system_type: 'S4HANA' | 'BI4' | 'BTP' | 'ProcessMining';
  host: string;
  port?: number;
  client: string;
  description?: string;
}

export interface SapSystemUpdate {
  name?: string;
  status?: 'active' | 'inactive' | 'maintenance';
  host?: string;
  port?: number;
  description?: string;
}

export interface SapSystemResponse {
  id: string;
  name: string;
  system_id: string;
  system_type: 'S4HANA' | 'BI4' | 'BTP' | 'ProcessMining';
  host: string;
  port?: number;
  client: string;
  status: 'active' | 'inactive' | 'maintenance';
  description?: string | null;
  last_heartbeat?: string | null;
  created_at: string;
  updated_at: string;
}

export interface RemediationExecute {
  action_type: 'restart_service' | 'clear_cache' | 'scale_resources' | 'failover' | 'custom_script';
  parameters?: Record<string, unknown> | null;
  requires_approval?: boolean;
}

export interface RemediationActionUpdate {
  status?: 'approved' | 'cancelled';
  approval_notes?: string;
}

export interface RemediationActionResponse {
  id: string;
  incident_id: string;
  action_type: 'restart_service' | 'clear_cache' | 'scale_resources' | 'failover' | 'custom_script';
  status: 'pending' | 'approved' | 'executing' | 'completed' | 'failed' | 'cancelled';
  parameters?: Record<string, unknown> | null;
  requires_approval: boolean;
  approval_notes?: string | null;
  execution_log?: string | null;
  risk_score?: number | null;
  created_at: string;
  updated_at: string;
  executed_at?: string | null;
}

export interface DashboardMetricsResponse {
  total_incidents: number;
  active_incidents: number;
  mttr_minutes: number;
  auto_remediation_rate: number;
  system_health: {
    Dialog: 'healthy' | 'warning' | 'critical';
    Batch: 'healthy' | 'warning' | 'critical';
    Database: 'healthy' | 'warning' | 'critical';
    RFC: 'healthy' | 'warning' | 'critical';
  };
  sla_compliance?: number;
}

export interface IncidentListParams {
  status?: ('open' | 'in_progress' | 'resolved' | 'closed')[];
  severity?: ('P1' | 'P2' | 'P3' | 'P4')[];
  sap_domain?: ('Dialog' | 'Batch' | 'Database' | 'RFC' | 'Business')[];
  assigned_to?: string;
  page?: number;
  page_size?: number;
  sort_by?: 'created_at' | 'updated_at' | 'severity' | 'title';
  order?: 'asc' | 'desc';
}

export interface IncidentListResponse {
  items: IncidentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface SapSystemListParams {
  system_type?: ('S4HANA' | 'BI4' | 'BTP' | 'ProcessMining')[];
  status?: ('active' | 'inactive' | 'maintenance')[];
  page?: number;
  page_size?: number;
}

export interface SapSystemListResponse {
  items: SapSystemResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface RemediationActionListParams {
  incident_id?: string;
  status?: ('pending' | 'approved' | 'executing' | 'completed' | 'failed' | 'cancelled')[];
  action_type?: ('restart_service' | 'clear_cache' | 'scale_resources' | 'failover' | 'custom_script')[];
  page?: number;
  page_size?: number;
}

export interface RemediationActionListResponse {
  items: RemediationActionResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DashboardMetricsParams {
  time_range?: '1h' | '4h' | '24h' | '7d';
  sap_domain?: ('Dialog' | 'Batch' | 'Database' | 'RFC')[];
}

export const INCIDENT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type IncidentStatus = typeof INCIDENT_STATUS_OPTIONS[number];

export const SEVERITY_OPTIONS = ['P1', 'P2', 'P3', 'P4'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];

export const SAP_DOMAIN_OPTIONS = ['Dialog', 'Batch', 'Database', 'RFC', 'Business'] as const;
export type SapDomain = typeof SAP_DOMAIN_OPTIONS[number];

export const SYSTEM_TYPE_OPTIONS = ['S4HANA', 'BI4', 'BTP', 'ProcessMining'] as const;
export type SystemType = typeof SYSTEM_TYPE_OPTIONS[number];

export const SYSTEM_STATUS_OPTIONS = ['active', 'inactive', 'maintenance'] as const;
export type SystemStatus = typeof SYSTEM_STATUS_OPTIONS[number];

export const ACTION_TYPE_OPTIONS = ['restart_service', 'clear_cache', 'scale_resources', 'failover', 'custom_script'] as const;
export type ActionType = typeof ACTION_TYPE_OPTIONS[number];

export const REMEDIATION_STATUS_OPTIONS = ['pending', 'approved', 'executing', 'completed', 'failed', 'cancelled'] as const;
export type RemediationStatus = typeof REMEDIATION_STATUS_OPTIONS[number];

export const TIME_RANGE_OPTIONS = ['1h', '4h', '24h', '7d'] as const;
export type TimeRange = typeof TIME_RANGE_OPTIONS[number];

export const HEALTH_STATUS_OPTIONS = ['healthy', 'warning', 'critical'] as const;
export type HealthStatus = typeof HEALTH_STATUS_OPTIONS[number];