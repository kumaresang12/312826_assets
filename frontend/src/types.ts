export const PHASE_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed', 'blocked'] as const;
export type PhaseStatus = typeof PHASE_STATUS_OPTIONS[number];
export const MODULE_STATUS_OPTIONS = ['pending', 'migrating', 'testing', 'completed', 'rolled_back'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];
export const MODULE_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type ModulePriority = typeof MODULE_PRIORITY_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'e2e', 'visual', 'accessibility', 'performance'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const TEST_RESULT_OPTIONS = ['passed', 'failed', 'skipped'] as const;
export type TestResult = typeof TEST_RESULT_OPTIONS[number];
export interface PhaseResponse {
  id: string;
  phase_number: number;
  name: string;
  description: string;
  planned_start_date: string;
  planned_end_date: string;
  actual_start_date: string | null;
  actual_end_date: string | null;
  status: PhaseStatus;
  module_count: number;
  created_at: string;
  updated_at: string;
}
export interface PhaseCreate {
  phase_number: number;
  name: string;
  description: string;
  planned_start_date: string;
  planned_end_date: string;
  status?: PhaseStatus;
}
export interface PhaseUpdate {
  name?: string;
  description?: string;
  planned_start_date?: string;
  planned_end_date?: string;
  actual_start_date?: string | null;
  actual_end_date?: string | null;
  status?: PhaseStatus;
}
export interface ModuleResponse {
  id: string;
  name: string;
  description: string | null;
  phase_id: string;
  phase_name: string;
  priority: ModulePriority;
  angular_loc: number;
  react_loc: number;
  test_coverage: number;
  status: ModuleStatus;
  created_at: string;
  updated_at: string;
}
export interface ModuleCreate {
  name: string;
  description?: string;
  phase_id: string;
  priority: ModulePriority;
  angular_loc?: number;
  status?: ModuleStatus;
}
export interface ModuleUpdate {
  name?: string;
  description?: string;
  phase_id?: string;
  priority?: ModulePriority;
  angular_loc?: number;
  react_loc?: number;
  test_coverage?: number;
  status?: ModuleStatus;
}
export interface ModuleListResponse {
  items: ModuleResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ModuleListParams {
  phase_id?: string;
  status?: string;
  priority?: string;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface TestRunResponse {
  id: string;
  module_id: string;
  module_name: string;
  test_type: TestType;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  skipped_tests: number;
  coverage_percent: number | null;
  duration_seconds: number | null;
  result: TestResult;
  notes: string | null;
  executed_at: string;
  created_at: string;
}
export interface TestRunCreate {
  module_id: string;
  test_type: TestType;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  skipped_tests?: number;
  coverage_percent?: number;
  duration_seconds?: number;
  notes?: string;
}
export interface TestRunListResponse {
  items: TestRunResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TestRunListParams {
  module_id?: string;
  test_type?: string;
  result?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface DashboardSummary {
  total_phases: number;
  completed_phases: number;
  in_progress_phases: number;
  total_modules: number;
  completed_modules: number;
  migrating_modules: number;
  average_test_coverage: number;
  total_test_runs: number;
  passed_test_runs: number;
  failed_test_runs: number;
  overall_progress_percent: number;
}
export interface PhaseListParams {
  status?: string;
  sort_by?: string;
  order?: string;
}