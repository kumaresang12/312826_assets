export const SERVICE_STATUS_OPTIONS = ['pending', 'in_progress', 'parallel_running', 'cutover', 'completed', 'rolled_back'] as const;
export type ServiceStatus = typeof SERVICE_STATUS_OPTIONS[number];
export const VALIDATION_RESULT_OPTIONS = ['passed', 'failed', 'in_progress'] as const;
export type ValidationResult = typeof VALIDATION_RESULT_OPTIONS[number];
export const INCIDENT_SEVERITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type IncidentSeverity = typeof INCIDENT_SEVERITY_OPTIONS[number];
export const INCIDENT_STATUS_OPTIONS = ['open', 'investigating', 'resolved', 'closed'] as const;
export type IncidentStatus = typeof INCIDENT_STATUS_OPTIONS[number];
export interface ServiceResponse {
  id: string;
  name: string;
  description?: string;
  wave: number;
  migration_lead: string;
  status: ServiceStatus;
  java_repo_url?: string;
  python_repo_url?: string;
  licensing_cost_annual?: number;
  actual_savings_realized?: number;
  target_cutover_date?: string;
  actual_cutover_date?: string;
  created_at: string;
  updated_at: string;
}
export interface ServiceCreate {
  name: string;
  description?: string;
  wave: number;
  migration_lead: string;
  java_repo_url?: string;
  python_repo_url?: string;
  licensing_cost_annual?: number;
  target_cutover_date?: string;
}
export interface ServiceUpdate {
  name?: string;
  description?: string;
  wave?: number;
  migration_lead?: string;
  status?: ServiceStatus;
  java_repo_url?: string;
  python_repo_url?: string;
  licensing_cost_annual?: number;
  actual_savings_realized?: number;
  target_cutover_date?: string;
  actual_cutover_date?: string;
}
export interface ServiceListParams {
  status?: string;
  wave?: number;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface ServiceListResponse {
  items: ServiceResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface ValidationResponse {
  id: string;
  service_id: string;
  service_name?: string;
  run_date: string;
  result: ValidationResult;
  pylint_score?: number;
  test_coverage_unit?: number;
  test_coverage_integration?: number;
  contract_tests_passed?: boolean;
  latency_p95_ms?: number;
  throughput_rps?: number;
  memory_usage_mb?: number;
  security_vulnerabilities_critical?: number;
  security_vulnerabilities_high?: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}
export interface ValidationCreate {
  service_id: string;
  run_date: string;
  pylint_score?: number;
  test_coverage_unit?: number;
  test_coverage_integration?: number;
  contract_tests_passed?: boolean;
  latency_p95_ms?: number;
  throughput_rps?: number;
  memory_usage_mb?: number;
  security_vulnerabilities_critical?: number;
  security_vulnerabilities_high?: number;
  notes?: string;
}
export interface ValidationUpdate {
  result?: ValidationResult;
  pylint_score?: number;
  test_coverage_unit?: number;
  test_coverage_integration?: number;
  contract_tests_passed?: boolean;
  latency_p95_ms?: number;
  throughput_rps?: number;
  memory_usage_mb?: number;
  security_vulnerabilities_critical?: number;
  security_vulnerabilities_high?: number;
  notes?: string;
}
export interface ValidationListParams {
  service_id?: string;
  result?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface ValidationListResponse {
  items: ValidationResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface IncidentResponse {
  id: string;
  incident_number?: string;
  service_id: string;
  service_name?: string;
  title: string;
  description?: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  reported_by?: string;
  reported_at: string;
  resolution_notes?: string;
  resolved_at?: string;
  created_at: string;
  updated_at: string;
}
export interface IncidentCreate {
  service_id: string;
  title: string;
  description?: string;
  severity: IncidentSeverity;
  reported_by?: string;
}
export interface IncidentUpdate {
  title?: string;
  description?: string;
  severity?: IncidentSeverity;
  status?: IncidentStatus;
  resolution_notes?: string;
  resolved_at?: string;
}
export interface IncidentListParams {
  service_id?: string;
  severity?: string;
  status?: string;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface IncidentListResponse {
  items: IncidentResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardSummary {
  total_services: number;
  services_by_status: {
    pending: number;
    in_progress: number;
    parallel_running: number;
    cutover: number;
    completed: number;
    rolled_back: number;
  };
  total_licensing_cost_target: number;
  total_savings_realized: number;
  open_incidents_count: number;
  critical_incidents_count: number;
  validations_passed_this_week: number;
  validations_failed_this_week: number;
}