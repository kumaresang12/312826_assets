export const MODULE_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'completed', 'blocked'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];
export const MODULE_PHASE_OPTIONS = ['foundation', 'module_migration', 'feature_completion', 'optimization', 'stabilization'] as const;
export type ModulePhase = typeof MODULE_PHASE_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'e2e', 'visual', 'performance', 'accessibility', 'security'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const INCIDENT_SEVERITY_OPTIONS = ['p0', 'p1', 'p2', 'p3'] as const;
export type IncidentSeverity = typeof INCIDENT_SEVERITY_OPTIONS[number];
export const INCIDENT_STATUS_OPTIONS = ['open', 'investigating', 'resolved', 'closed'] as const;
export type IncidentStatus = typeof INCIDENT_STATUS_OPTIONS[number];
export interface ModuleResponse {
  id: string;
  name: string;
  description: string | null;
  component_count: number;
  status: ModuleStatus;
  phase: ModulePhase;
  priority: number;
  progress_percent: number;
  target_completion_date: string | null;
  owner: string | null;
  created_at: string;
  updated_at: string;
}
export interface ModuleCreate {
  name: string;
  description?: string;
  component_count: number;
  phase: ModulePhase;
  priority: number;
  target_completion_date?: string;
  owner?: string;
}
export interface ModuleUpdate {
  name?: string;
  description?: string;
  component_count?: number;
  status?: ModuleStatus;
  phase?: ModulePhase;
  priority?: number;
  progress_percent?: number;
  target_completion_date?: string;
  owner?: string;
}
export interface ModuleListParams {
  search?: string;
  status?: ModuleStatus;
  phase?: ModulePhase;
  sort_by?: string;
  order?: string;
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
export interface TestResultResponse {
  id: string;
  module_id: string;
  module_name: string;
  test_type: TestType;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  coverage_percent: number | null;
  lighthouse_score: number | null;
  bundle_size_kb: number | null;
  passed: boolean;
  notes: string | null;
  run_date: string;
  created_at: string;
}
export interface TestResultCreate {
  module_id: string;
  test_type: TestType;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  coverage_percent?: number;
  lighthouse_score?: number;
  bundle_size_kb?: number;
  notes?: string;
}
export interface TestResultListParams {
  module_id?: string;
  test_type?: TestType;
  passed?: boolean;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface TestResultListResponse {
  items: TestResultResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface IncidentResponse {
  id: string;
  incident_number: string;
  module_id: string | null;
  module_name: string | null;
  title: string;
  description: string | null;
  severity: IncidentSeverity;
  status: IncidentStatus;
  reported_by: string | null;
  assigned_to: string | null;
  resolution_notes: string | null;
  reported_at: string;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface IncidentCreate {
  module_id?: string;
  title: string;
  description?: string;
  severity: IncidentSeverity;
  reported_by?: string;
}
export interface IncidentUpdate {
  module_id?: string;
  title?: string;
  description?: string;
  severity?: IncidentSeverity;
  status?: IncidentStatus;
  resolution_notes?: string;
  assigned_to?: string;
}
export interface IncidentListParams {
  search?: string;
  module_id?: string;
  severity?: IncidentSeverity;
  status?: IncidentStatus;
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
  total_modules: number;
  completed_modules: number;
  in_progress_modules: number;
  blocked_modules: number;
  overall_progress_percent: number;
  total_components: number;
  migrated_components: number;
  average_coverage_percent: number;
  open_incidents: number;
  p0_incidents: number;
  p1_incidents: number;
  latest_lighthouse_score: number | null;
}