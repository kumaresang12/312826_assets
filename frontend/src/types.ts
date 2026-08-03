export const DEPLOYMENT_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'rolled_back', 'failed'] as const;
export type DeploymentStatus = typeof DEPLOYMENT_STATUS_OPTIONS[number];
export const ENVIRONMENT_OPTIONS = ['development', 'staging', 'production'] as const;
export type Environment = typeof ENVIRONMENT_OPTIONS[number];
export const INCIDENT_SEVERITY_OPTIONS = ['P0', 'P1', 'P2', 'P3'] as const;
export type IncidentSeverity = typeof INCIDENT_SEVERITY_OPTIONS[number];
export const INCIDENT_STATUS_OPTIONS = ['open', 'investigating', 'mitigated', 'resolved', 'closed'] as const;
export type IncidentStatus = typeof INCIDENT_STATUS_OPTIONS[number];
export const METRIC_TYPE_OPTIONS = ['tti', 'bundle_size', 'error_rate', 'traffic_percentage'] as const;
export type MetricType = typeof METRIC_TYPE_OPTIONS[number];
export interface DeploymentResponse {
  id: string;
  deployment_number: string;
  version: string;
  environment: Environment;
  status: DeploymentStatus;
  description: string;
  scheduled_at: string;
  completed_at: string | null;
  traffic_percentage: number;
  feature_flags: string;
  rollback_reason: string | null;
  created_at: string;
  updated_at: string;
}
export interface DeploymentCreate {
  version: string;
  environment: Environment;
  scheduled_at: string;
  description?: string;
  traffic_percentage?: number;
  feature_flags?: string;
}
export interface DeploymentUpdate {
  description?: string;
  status?: DeploymentStatus;
  traffic_percentage?: number;
  feature_flags?: string;
  completed_at?: string;
}
export interface DeploymentListParams {
  search?: string;
  status?: DeploymentStatus;
  environment?: Environment;
  sort_by?: 'created_at' | 'scheduled_at' | 'version';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DeploymentListResponse {
  items: DeploymentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface IncidentResponse {
  id: string;
  incident_number: string;
  title: string;
  description: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  deployment_id: string;
  deployment_version: string;
  assignee: string;
  resolution_notes: string;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface IncidentCreate {
  title: string;
  deployment_id: string;
  severity: IncidentSeverity;
  description?: string;
  assignee?: string;
}
export interface IncidentUpdate {
  title?: string;
  description?: string;
  severity?: IncidentSeverity;
  status?: IncidentStatus;
  assignee?: string;
  resolution_notes?: string;
  resolved_at?: string;
}
export interface IncidentListParams {
  search?: string;
  severity?: IncidentSeverity;
  status?: IncidentStatus;
  deployment_id?: string;
  sort_by?: 'created_at' | 'severity' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface IncidentListResponse {
  items: IncidentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface MetricResponse {
  id: string;
  deployment_id: string;
  deployment_version: string;
  metric_type: MetricType;
  value: number;
  unit: string;
  recorded_at: string;
  meets_target: boolean;
  created_at: string;
}
export interface MetricCreate {
  deployment_id: string;
  metric_type: MetricType;
  value: number;
  unit?: string;
  recorded_at?: string;
}
export interface MetricListParams {
  deployment_id?: string;
  metric_type?: MetricType;
  from_date?: string;
  to_date?: string;
  sort_by?: 'recorded_at' | 'metric_type';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface MetricListResponse {
  items: MetricResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardSummary {
  total_deployments: number;
  active_deployments: number;
  completed_deployments: number;
  failed_deployments: number;
  open_incidents: number;
  p0_incidents: number;
  p1_incidents: number;
  current_traffic_percentage: number;
  latest_tti: number | null;
  latest_bundle_size: number | null;
  latest_error_rate: number | null;
}
export interface RollbackRequest {
  reason: string;
}