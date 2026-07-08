export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface ServiceRequest {
  name: string;
  description?: string;
  technology: 'java' | 'go';
  status: 'development' | 'testing' | 'parallel_run' | 'production' | 'deprecated';
  repository_url?: string;
  test_coverage?: number;
}

export interface ServiceResponse {
  id: string;
  name: string;
  description?: string;
  technology: 'java' | 'go';
  status: 'development' | 'testing' | 'parallel_run' | 'production' | 'deprecated';
  repository_url?: string;
  test_coverage?: number;
  created_at: string;
  updated_at: string;
}

export interface ParallelRunRequest {
  service_id: string;
  name?: string;
  java_endpoint: string;
  go_endpoint: string;
  test_data_size?: number;
  timeout_seconds?: number;
}

export interface ParallelRunResponse {
  id: string;
  service_id: string;
  name?: string;
  java_endpoint: string;
  go_endpoint: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  test_data_size?: number;
  timeout_seconds?: number;
  success_rate?: number;
  avg_latency_ms?: number;
  data_consistency_score?: number;
  started_at?: string;
  completed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface ComplianceCheckRequest {
  service_id: string;
  check_type: 'security' | 'performance' | 'code_review' | 'functional_test' | 'operational_readiness' | 'business_signoff';
  assignee?: string;
  due_date?: string;
  notes?: string;
}

export interface ComplianceCheckResponse {
  id: string;
  service_id: string;
  check_type: 'security' | 'performance' | 'code_review' | 'functional_test' | 'operational_readiness' | 'business_signoff';
  status: 'pending' | 'in_progress' | 'passed' | 'failed' | 'waived';
  assignee?: string;
  due_date?: string;
  completed_date?: string;
  notes?: string;
  evidence_url?: string;
  created_at: string;
  updated_at: string;
}

export interface DashboardStats {
  total_services: number;
  services_in_migration: number;
  active_parallel_runs: number;
  pending_compliance_checks: number;
  migration_completion_rate: number;
  avg_test_coverage: number;
}

export interface ServicesListParams {
  status?: 'development' | 'testing' | 'parallel_run' | 'production' | 'deprecated';
  technology?: 'java' | 'go';
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ServicesListResponse {
  services: ServiceResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ParallelRunsListParams {
  status?: 'pending' | 'running' | 'completed' | 'failed';
  service_id?: string;
  page?: number;
  page_size?: number;
}

export interface ParallelRunsListResponse {
  runs: ParallelRunResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ComplianceChecksListParams {
  status?: ('pending' | 'in_progress' | 'passed' | 'failed' | 'waived')[];
  check_type?: ('security' | 'performance' | 'code_review' | 'functional_test' | 'operational_readiness' | 'business_signoff')[];
  service_id?: string;
  page?: number;
  page_size?: number;
}

export interface ComplianceChecksListResponse {
  checks: ComplianceCheckResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const SERVICE_STATUS_OPTIONS = ['development', 'testing', 'parallel_run', 'production', 'deprecated'] as const;
export type ServiceStatus = typeof SERVICE_STATUS_OPTIONS[number];

export const TECHNOLOGY_OPTIONS = ['java', 'go'] as const;
export type Technology = typeof TECHNOLOGY_OPTIONS[number];

export const PARALLEL_RUN_STATUS_OPTIONS = ['pending', 'running', 'completed', 'failed'] as const;
export type ParallelRunStatus = typeof PARALLEL_RUN_STATUS_OPTIONS[number];

export const COMPLIANCE_CHECK_TYPE_OPTIONS = ['security', 'performance', 'code_review', 'functional_test', 'operational_readiness', 'business_signoff'] as const;
export type ComplianceCheckType = typeof COMPLIANCE_CHECK_TYPE_OPTIONS[number];

export const COMPLIANCE_CHECK_STATUS_OPTIONS = ['pending', 'in_progress', 'passed', 'failed', 'waived'] as const;
export type ComplianceCheckStatus = typeof COMPLIANCE_CHECK_STATUS_OPTIONS[number];