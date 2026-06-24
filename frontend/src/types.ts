export const APPLICATION_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'deployed', 'rolled_back'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const BENCHMARK_TYPE_OPTIONS = ['api_response', 'batch_job', 'memory_usage', 'cpu_usage'] as const;
export type BenchmarkType = typeof BENCHMARK_TYPE_OPTIONS[number];
export const BENCHMARK_STATUS_OPTIONS = ['passed', 'failed', 'within_threshold'] as const;
export type BenchmarkStatus = typeof BENCHMARK_STATUS_OPTIONS[number];
export const INCIDENT_SEVERITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type IncidentSeverity = typeof INCIDENT_SEVERITY_OPTIONS[number];
export const INCIDENT_STATUS_OPTIONS = ['open', 'investigating', 'resolved', 'closed'] as const;
export type IncidentStatus = typeof INCIDENT_STATUS_OPTIONS[number];

export interface ApplicationResponse {
  id: string;
  name: string;
  description: string | null;
  java_loc: number;
  python_loc: number | null;
  status: ApplicationStatus;
  priority: Priority;
  target_completion_date: string | null;
  assigned_team: string | null;
  test_coverage_target: number;
  current_test_coverage: number | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationCreate {
  name: string;
  description?: string;
  java_loc: number;
  priority: Priority;
  target_completion_date?: string;
  assigned_team?: string;
  test_coverage_target?: number;
}

export interface ApplicationUpdate {
  name?: string;
  description?: string;
  status?: ApplicationStatus;
  priority?: Priority;
  target_completion_date?: string;
  assigned_team?: string;
  test_coverage_target?: number;
  current_test_coverage?: number;
  python_loc?: number;
}

export interface ApplicationListParams {
  search?: string;
  status?: ApplicationStatus;
  priority?: Priority;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}

export interface ApplicationListResponse {
  items: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface BenchmarkResponse {
  id: string;
  application_id: string;
  application_name: string;
  benchmark_type: BenchmarkType;
  endpoint_or_job_name: string;
  java_baseline_ms: number;
  python_result_ms: number;
  improvement_percentage: number;
  status: BenchmarkStatus;
  notes: string | null;
  created_at: string;
}

export interface BenchmarkCreate {
  application_id: string;
  benchmark_type: BenchmarkType;
  endpoint_or_job_name: string;
  java_baseline_ms: number;
  python_result_ms: number;
  notes?: string;
}

export interface BenchmarkListParams {
  application_id?: string;
  benchmark_type?: BenchmarkType;
  status?: BenchmarkStatus;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}

export interface BenchmarkListResponse {
  items: BenchmarkResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface IncidentResponse {
  id: string;
  incident_number: string;
  application_id: string;
  application_name: string;
  title: string;
  description: string | null;
  severity: IncidentSeverity;
  status: IncidentStatus;
  reported_by: string | null;
  assigned_to: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface IncidentCreate {
  application_id: string;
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
  assigned_to?: string;
  resolution_notes?: string;
}

export interface IncidentListParams {
  application_id?: string;
  severity?: IncidentSeverity;
  status?: IncidentStatus;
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
  total_pages: number;
}

export interface DashboardStats {
  total_applications: number;
  applications_by_status: {
    pending: number;
    in_progress: number;
    testing: number;
    deployed: number;
    rolled_back: number;
  };
  avg_test_coverage: number;
  total_benchmarks: number;
  benchmarks_passed_percentage: number;
  open_incidents: number;
  critical_incidents: number;
}