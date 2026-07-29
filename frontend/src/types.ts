export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface IncidentRequest {
  title: string;
  description?: string;
  severity: 'P1' | 'P2' | 'P3';
  system_id: string;
  affected_components?: string[];
  business_impact?: string;
}

export interface IncidentResponse {
  id: string;
  incident_number: string;
  title: string;
  description?: string;
  severity: 'P1' | 'P2' | 'P3';
  status: 'open' | 'investigating' | 'resolved';
  system_id: string;
  system_name?: string;
  affected_components?: string[];
  business_impact?: string;
  root_cause: string | null;
  resolution: string | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

export const SEVERITY_OPTIONS = ['P1', 'P2', 'P3'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];

export const STATUS_OPTIONS = ['open', 'investigating', 'resolved'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export interface IncidentListParams {
  status?: string;
  severity?: string;
  system?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface IncidentListResponse {
  items: IncidentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface RemediationRequest {
  action_type: 'restart_service' | 'clear_cache' | 'reset_connection' | 'scale_resources';
  action_name: string;
  parameters?: Record<string, unknown>;
  requires_approval?: boolean;
}

export interface RemediationResponse {
  id: string;
  incident_id: string;
  action_type: 'restart_service' | 'clear_cache' | 'reset_connection' | 'scale_resources';
  action_name: string;
  status: 'pending' | 'executing' | 'completed' | 'failed';
  parameters?: Record<string, unknown>;
  result: string | null;
  error_message: string | null;
  executed_at: string;
  completed_at: string | null;
}

export const ACTION_TYPE_OPTIONS = ['restart_service', 'clear_cache', 'reset_connection', 'scale_resources'] as const;
export type ActionType = typeof ACTION_TYPE_OPTIONS[number];

export const REMEDIATION_STATUS_OPTIONS = ['pending', 'executing', 'completed', 'failed'] as const;
export type RemediationStatus = typeof REMEDIATION_STATUS_OPTIONS[number];

export interface ExecutiveDashboard {
  system_health: {
    healthy_systems: number;
    total_systems: number;
    availability_pct: number;
  };
  active_incidents: {
    p1_count: number;
    p2_count: number;
    p3_count: number;
    total_count: number;
  };
  performance_metrics: {
    avg_response_time_ms: number;
    rfc_calls_per_second: number;
    active_users: number;
    batch_jobs_running: number;
  };
  sla_status: {
    current_month_pct: number;
    target_pct: number;
  };
}

export interface OperationsDashboard {
  real_time_metrics: {
    cpu_usage_pct: number;
    memory_usage_pct: number;
    db_locks_count: number;
    queue_depth: number;
  };
  recent_alerts: AlertSummary[];
  correlation_events: CorrelationEvent[];
}

export interface AlertSummary {
  id: string;
  message: string;
  severity: 'info' | 'warning' | 'critical';
  system_name: string;
  timestamp: string;
}

export interface CorrelationEvent {
  id: string;
  event_type: string;
  affected_systems: string[];
  confidence_score: number;
  timestamp: string;
}

export const ALERT_SEVERITY_OPTIONS = ['info', 'warning', 'critical'] as const;
export type AlertSeverity = typeof ALERT_SEVERITY_OPTIONS[number];

export interface SystemRequest {
  name: string;
  system_type: 'S4HANA' | 'BTP' | 'SAC' | 'SuccessFactors' | 'Ariba' | 'Concur';
  environment: 'production' | 'staging' | 'development';
  endpoint: string;
  description?: string;
}

export interface SystemResponse {
  id: string;
  name: string;
  system_type: 'S4HANA' | 'BTP' | 'SAC' | 'SuccessFactors' | 'Ariba' | 'Concur';
  environment: 'production' | 'staging' | 'development';
  endpoint: string;
  description?: string;
  status: 'healthy' | 'warning' | 'critical';
  last_check: string | null;
  created_at: string;
  updated_at: string;
}

export const SYSTEM_TYPE_OPTIONS = ['S4HANA', 'BTP', 'SAC', 'SuccessFactors', 'Ariba', 'Concur'] as const;
export type SystemType = typeof SYSTEM_TYPE_OPTIONS[number];

export const ENVIRONMENT_OPTIONS = ['production', 'staging', 'development'] as const;
export type Environment = typeof ENVIRONMENT_OPTIONS[number];

export const SYSTEM_STATUS_OPTIONS = ['healthy', 'warning', 'critical'] as const;
export type SystemStatus = typeof SYSTEM_STATUS_OPTIONS[number];

export interface SystemListParams {
  environment?: string;
  status?: string[];
  search?: string;
}

export interface SystemListResponse {
  items: SystemResponse[];
}

export interface SystemMetrics {
  cpu_usage: MetricPoint[];
  memory_usage: MetricPoint[];
  response_times: MetricPoint[];
  error_rates: MetricPoint[];
}

export interface MetricPoint {
  timestamp: string;
  value: number;
}

export const TIME_RANGE_OPTIONS = ['1h', '6h', '24h', '7d'] as const;
export type TimeRange = typeof TIME_RANGE_OPTIONS[number];

export interface CreateIncident extends Omit<IncidentRequest, 'affected_components'> {
  affected_components: string;
}

export interface CreateSystem extends SystemRequest {}

export interface CreateRemediation extends Omit<RemediationRequest, 'parameters'> {
  parameters: string;
}