export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface AuditLogResponse {
  id: string;
  user_id: string;
  action_type: ActionType;
  resource_type: string;
  resource_id: string | null;
  timestamp: string;
  ip_address: string;
  user_agent: string;
  details: Record<string, unknown> | null;
  compliance_framework: ComplianceFramework;
  severity: Severity;
  created_at: string;
}

export interface AuditLogListParams {
  user_id?: string;
  action_type?: ActionType;
  resource_type?: string;
  compliance_framework?: ComplianceFramework[];
  severity?: Severity[];
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}

export interface AuditLogListResponse {
  items: AuditLogResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface IncidentRequest {
  title: string;
  description: string;
  incident_type: IncidentType;
  severity: Severity;
  status?: IncidentStatus;
  assigned_to?: string | null;
  detected_at: string;
  affected_systems?: string[];
  remediation_steps?: string | null;
}

export interface IncidentResponse {
  id: string;
  incident_number: string;
  title: string;
  description: string;
  incident_type: IncidentType;
  severity: Severity;
  status: IncidentStatus;
  assigned_to: string | null;
  detected_at: string;
  resolved_at: string | null;
  affected_systems: string[];
  remediation_steps: string | null;
  created_at: string;
  updated_at: string;
}

export interface IncidentListParams {
  status?: IncidentStatus[];
  severity?: Severity[];
  incident_type?: IncidentType;
  assigned_to?: string;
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

export interface ComplianceCheckRequest {
  name: string;
  framework: ComplianceFramework;
  control_id: string;
  control_category: string;
  description: string;
  check_script: string;
  schedule?: Schedule;
  enabled?: boolean;
  notification_threshold?: NotificationThreshold;
}

export interface ComplianceCheckResponse {
  id: string;
  name: string;
  framework: ComplianceFramework;
  control_id: string;
  control_category: string;
  description: string;
  check_script: string;
  schedule: Schedule;
  enabled: boolean;
  status: CheckStatus;
  last_run_at: string | null;
  last_result: string | null;
  notification_threshold: NotificationThreshold;
  created_at: string;
  updated_at: string;
}

export interface ComplianceCheckListParams {
  framework?: ComplianceFramework[];
  status?: CheckStatus[];
  control_category?: string;
  last_run_after?: string;
  page?: number;
  page_size?: number;
}

export interface ComplianceCheckListResponse {
  items: ComplianceCheckResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardMetricsResponse {
  total_incidents: number;
  open_incidents: number;
  critical_incidents: number;
  compliance_score: number;
  framework_scores: {
    HIPAA?: number;
    PCI_DSS?: number;
    SOC2?: number;
  };
  recent_incidents: IncidentResponse[];
  top_violations: string[];
}

export const ACTION_TYPE_OPTIONS = ['CREATE', 'READ', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT'] as const;
export type ActionType = typeof ACTION_TYPE_OPTIONS[number];

export const COMPLIANCE_FRAMEWORK_OPTIONS = ['HIPAA', 'PCI_DSS', 'SOC2'] as const;
export type ComplianceFramework = typeof COMPLIANCE_FRAMEWORK_OPTIONS[number];

export const SEVERITY_OPTIONS = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];

export const INCIDENT_STATUS_OPTIONS = ['OPEN', 'INVESTIGATING', 'RESOLVED', 'CLOSED'] as const;
export type IncidentStatus = typeof INCIDENT_STATUS_OPTIONS[number];

export const INCIDENT_TYPE_OPTIONS = ['DATA_BREACH', 'UNAUTHORIZED_ACCESS', 'SYSTEM_COMPROMISE', 'COMPLIANCE_VIOLATION'] as const;
export type IncidentType = typeof INCIDENT_TYPE_OPTIONS[number];

export const CHECK_STATUS_OPTIONS = ['PASSING', 'FAILING', 'WARNING', 'NOT_TESTED'] as const;
export type CheckStatus = typeof CHECK_STATUS_OPTIONS[number];

export const SCHEDULE_OPTIONS = ['MANUAL', 'HOURLY', 'DAILY', 'WEEKLY'] as const;
export type Schedule = typeof SCHEDULE_OPTIONS[number];

export const NOTIFICATION_THRESHOLD_OPTIONS = ['ALL', 'WARNING', 'FAILURE'] as const;
export type NotificationThreshold = typeof NOTIFICATION_THRESHOLD_OPTIONS[number];

export const TIMEFRAME_OPTIONS = ['24h', '7d', '30d', '90d'] as const;
export type Timeframe = typeof TIMEFRAME_OPTIONS[number];