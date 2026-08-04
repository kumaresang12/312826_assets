export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface IncidentRequest {
  title: string;
  description: string;
  system_id: string;
  category: 'performance' | 'availability' | 'security' | 'data' | 'integration';
  priority: 'p1' | 'p2' | 'p3' | 'p4';
  assigned_to: string | null;
  tags: string[];
}

export interface IncidentResponse {
  id: string;
  incident_number: string;
  title: string;
  description: string;
  system_id: string;
  category: 'performance' | 'availability' | 'security' | 'data' | 'integration';
  priority: 'p1' | 'p2' | 'p3' | 'p4';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  assigned_to: string | null;
  root_cause: string | null;
  confidence_score: number | null;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface AnomalyResponse {
  id: string;
  system_id: string;
  metric_name: string;
  current_value: number;
  baseline_value: number;
  deviation: number;
  severity: 'critical' | 'high' | 'medium' | 'low';
  status: 'active' | 'acknowledged' | 'resolved';
  description: string | null;
  detected_at: string;
  acknowledged_at: string | null;
}

export interface RecommendationResponse {
  id: string;
  incident_id: string;
  title: string;
  description: string;
  risk_level: 'low' | 'medium' | 'high';
  confidence_score: number;
  status: 'pending' | 'approved' | 'rejected' | 'executed';
  approval_comment: string | null;
  rejection_reason: string | null;
  execution_steps: string[];
  created_at: string;
  approved_at: string | null;
}

export interface AgentDecisionResponse {
  id: string;
  agent_type: 'triage' | 'anomaly' | 'rca' | 'recommendation';
  decision_type: string;
  incident_id: string | null;
  input_data: Record<string, unknown>;
  output_data: Record<string, unknown>;
  confidence_score: number;
  execution_time_ms: number;
  model_version: string | null;
  created_at: string;
}

export interface ExecutiveDashboardResponse {
  total_incidents: number;
  mttr_hours: number;
  fcr_percentage: number;
  sla_compliance: number;
  agent_resolved_percentage: number;
  incident_trends: Array<{
    date: string;
    count: number;
  }>;
}

export interface OperationsDashboardResponse {
  active_incidents: number;
  pending_approvals: number;
  recent_anomalies: number;
  system_health: Array<{
    system_id: string;
    status: 'healthy' | 'warning' | 'critical';
    health_score: number;
  }>;
}

export interface IncidentListParams {
  status?: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority?: 'p1' | 'p2' | 'p3' | 'p4';
  category?: 'performance' | 'availability' | 'security' | 'data' | 'integration';
  system_id?: string;
  assigned_to?: string;
  search?: string;
  sort_by?: 'created_at' | 'priority' | 'updated_at' | 'title';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface AnomalyListParams {
  system_id?: string;
  metric_name?: string;
  severity?: 'critical' | 'high' | 'medium' | 'low';
  status?: 'active' | 'acknowledged' | 'resolved';
  from_date?: string;
  to_date?: string;
  page?: number;
  page_size?: number;
}

export interface RecommendationListParams {
  incident_id?: string;
  status?: 'pending' | 'approved' | 'rejected' | 'executed';
  risk_level?: 'low' | 'medium' | 'high';
  page?: number;
  page_size?: number;
}

export interface AgentDecisionListParams {
  agent_type?: 'triage' | 'anomaly' | 'rca' | 'recommendation';
  incident_id?: string;
  from_date?: string;
  to_date?: string;
  page?: number;
  page_size?: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export const CATEGORY_OPTIONS = ['performance', 'availability', 'security', 'data', 'integration'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];

export const PRIORITY_OPTIONS = ['p1', 'p2', 'p3', 'p4'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const SEVERITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];

export const ANOMALY_STATUS_OPTIONS = ['active', 'acknowledged', 'resolved'] as const;
export type AnomalyStatus = typeof ANOMALY_STATUS_OPTIONS[number];

export const RECOMMENDATION_STATUS_OPTIONS = ['pending', 'approved', 'rejected', 'executed'] as const;
export type RecommendationStatus = typeof RECOMMENDATION_STATUS_OPTIONS[number];

export const RISK_LEVEL_OPTIONS = ['low', 'medium', 'high'] as const;
export type RiskLevel = typeof RISK_LEVEL_OPTIONS[number];

export const AGENT_TYPE_OPTIONS = ['triage', 'anomaly', 'rca', 'recommendation'] as const;
export type AgentType = typeof AGENT_TYPE_OPTIONS[number];