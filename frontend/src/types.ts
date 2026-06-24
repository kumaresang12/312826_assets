export const MODULE_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'deployed', 'rollback'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];
export const MODULE_PRIORITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type ModulePriority = typeof MODULE_PRIORITY_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'performance', 'security'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const TEST_RESULT_OPTIONS = ['passed', 'failed', 'running'] as const;
export type TestResult = typeof TEST_RESULT_OPTIONS[number];
export const INCIDENT_SEVERITY_OPTIONS = ['P1', 'P2', 'P3', 'P4'] as const;
export type IncidentSeverity = typeof INCIDENT_SEVERITY_OPTIONS[number];
export const INCIDENT_STATUS_OPTIONS = ['open', 'investigating', 'resolved', 'closed'] as const;
export type IncidentStatus = typeof INCIDENT_STATUS_OPTIONS[number];
export interface ModuleResponse {
  id: string;
  name: string;
  description: string | null;
  php_path: string;
  python_path: string | null;
  status: ModuleStatus;
  priority: ModulePriority;
  test_coverage: number;
  traffic_percentage: number;
  estimated_effort_hours: number | null;
  actual_effort_hours: number | null;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
}
export interface ModuleCreate {
  name: string;
  description?: string | null;
  php_path: string;
  python_path?: string | null;
  priority: ModulePriority;
  estimated_effort_hours?: number | null;
  assigned_to?: string | null;
}
export interface ModuleUpdate {
  name?: string;
  description?: string | null;
  php_path?: string;
  python_path?: string | null;
  status?: ModuleStatus;
  priority?: ModulePriority;
  test_coverage?: number;
  traffic_percentage?: number;
  estimated_effort_hours?: number | null;
  actual_effort_hours?: number | null;
  assigned_to?: string | null;
}
export interface ModuleListParams {
  search?: string;
  status?: ModuleStatus;
  priority?: ModulePriority;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ModuleListResponse {
  items: ModuleResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TestRunResponse {
  id: string;
  module_id: string;
  module_name: string;
  test_type: TestType;
  result: TestResult;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  coverage_percentage: number;
  p95_latency_ms: number | null;
  error_rate: number | null;
  notes: string | null;
  executed_at: string;
  created_at: string;
  updated_at: string;
}
export interface TestRunCreate {
  module_id: string;
  test_type: TestType;
  total_tests?: number;
  passed_tests?: number;
  failed_tests?: number;
  coverage_percentage?: number;
  p95_latency_ms?: number | null;
  error_rate?: number | null;
  notes?: string | null;
}
export interface TestRunUpdate {
  result?: TestResult;
  total_tests?: number;
  passed_tests?: number;
  failed_tests?: number;
  coverage_percentage?: number;
  p95_latency_ms?: number | null;
  error_rate?: number | null;
  notes?: string | null;
}
export interface TestRunListParams {
  module_id?: string;
  test_type?: TestType;
  result?: TestResult;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TestRunListResponse {
  items: TestRunResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface IncidentResponse {
  id: string;
  incident_number: string;
  title: string;
  description: string | null;
  severity: IncidentSeverity;
  status: IncidentStatus;
  module_id: string;
  module_name: string;
  assigned_to: string | null;
  root_cause: string | null;
  resolution: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface IncidentCreate {
  title: string;
  description?: string | null;
  severity: IncidentSeverity;
  module_id: string;
  assigned_to?: string | null;
  root_cause?: string | null;
  resolution?: string | null;
}
export interface IncidentUpdate {
  title?: string;
  description?: string | null;
  severity?: IncidentSeverity;
  status?: IncidentStatus;
  assigned_to?: string | null;
  root_cause?: string | null;
  resolution?: string | null;
  resolved_at?: string | null;
}
export interface IncidentListParams {
  module_id?: string;
  severity?: IncidentSeverity;
  status?: IncidentStatus;
  search?: string;
  sort_by?: string;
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
export interface DashboardStats {
  total_modules: number;
  modules_by_status: {
    pending: number;
    in_progress: number;
    testing: number;
    deployed: number;
    rollback: number;
  };
  average_test_coverage: number;
  total_incidents: number;
  open_incidents: number;
  p1_incidents: number;
  recent_test_runs: number;
  overall_traffic_percentage: number;
}