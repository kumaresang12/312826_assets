export const DEPLOYMENT_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'failed', 'rolled_back'] as const;
export type DeploymentStatus = typeof DEPLOYMENT_STATUS_OPTIONS[number];
export const ENVIRONMENT_TYPE_OPTIONS = ['development', 'staging', 'production'] as const;
export type EnvironmentType = typeof ENVIRONMENT_TYPE_OPTIONS[number];
export const ENVIRONMENT_STATUS_OPTIONS = ['healthy', 'degraded', 'unhealthy', 'maintenance'] as const;
export type EnvironmentStatus = typeof ENVIRONMENT_STATUS_OPTIONS[number];
export const REPORT_TYPE_OPTIONS = ['unit_test', 'integration_test', 'e2e_test', 'load_test', 'security_scan', 'performance'] as const;
export type ReportType = typeof REPORT_TYPE_OPTIONS[number];
export const VALIDATION_STATUS_OPTIONS = ['passed', 'failed', 'running', 'pending'] as const;
export type ValidationStatus = typeof VALIDATION_STATUS_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface DeploymentResponse {
  id: string;
  deployment_number: string;
  name: string;
  description: string;
  environment_id: string;
  environment_name: string;
  branch: string;
  commit_sha: string;
  status: DeploymentStatus;
  traffic_percentage: number;
  rollback_reason: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface DeploymentCreateRequest {
  name: string;
  description?: string;
  environment_id: string;
  branch: string;
  commit_sha: string;
  traffic_percentage?: number;
}
export interface DeploymentUpdateRequest {
  description?: string;
  status?: DeploymentStatus;
  traffic_percentage?: number;
}
export interface RollbackRequest {
  reason: string;
}
export interface DeploymentListParams {
  search?: string;
  status?: DeploymentStatus;
  environment?: EnvironmentType;
  sort_by?: string;
  order?: string;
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
export interface EnvironmentResponse {
  id: string;
  name: string;
  type: EnvironmentType;
  description: string;
  status: EnvironmentStatus;
  amplify_app_id: string;
  amplify_branch: string;
  cloudfront_distribution_id: string | null;
  domain_url: string | null;
  last_deployment_at: string | null;
  uptime_percentage: number | null;
  avg_response_time_ms: number | null;
  error_rate_percentage: number | null;
  created_at: string;
  updated_at: string;
}
export interface EnvironmentCreateRequest {
  name: string;
  type: EnvironmentType;
  description?: string;
  amplify_app_id: string;
  amplify_branch: string;
  cloudfront_distribution_id?: string;
  domain_url?: string;
}
export interface EnvironmentUpdateRequest {
  name?: string;
  description?: string;
  status?: EnvironmentStatus;
  cloudfront_distribution_id?: string;
  domain_url?: string;
}
export interface EnvironmentListParams {
  status?: EnvironmentStatus;
  page?: number;
  page_size?: number;
}
export interface EnvironmentListResponse {
  items: EnvironmentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ValidationReportResponse {
  id: string;
  report_number: string;
  deployment_id: string;
  deployment_name: string;
  report_type: ReportType;
  description: string;
  status: ValidationStatus;
  total_tests: number | null;
  passed_tests: number | null;
  failed_tests: number | null;
  skipped_tests: number | null;
  coverage_percentage: number | null;
  duration_seconds: number | null;
  summary: string | null;
  error_details: string | null;
  created_at: string;
  updated_at: string;
}
export interface ValidationReportCreateRequest {
  deployment_id: string;
  report_type: ReportType;
  description?: string;
}
export interface ValidationReportUpdateRequest {
  status?: ValidationStatus;
  total_tests?: number;
  passed_tests?: number;
  failed_tests?: number;
  skipped_tests?: number;
  coverage_percentage?: number;
  duration_seconds?: number;
  summary?: string;
  error_details?: string;
}
export interface ValidationReportListParams {
  deployment_id?: string;
  report_type?: ReportType;
  status?: ValidationStatus;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface ValidationReportListResponse {
  items: ValidationReportResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardSummaryResponse {
  total_deployments: number;
  active_deployments: number;
  completed_deployments: number;
  failed_deployments: number;
  total_environments: number;
  healthy_environments: number;
  validation_pass_rate: number;
  avg_deployment_time_minutes: number;
  recent_deployments: DeploymentResponse[];
  environment_health: EnvironmentResponse[];
}