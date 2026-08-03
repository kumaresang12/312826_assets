export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'completed', 'blocked'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const WAVE_OPTIONS = ['alpha', 'beta', 'rc', 'ga'] as const;
export type Wave = typeof WAVE_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'e2e', 'performance', 'accessibility'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const TEST_RESULT_OPTIONS = ['passed', 'failed', 'skipped'] as const;
export type TestResult = typeof TEST_RESULT_OPTIONS[number];
export const SEVERITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export interface ComponentResponse {
  id: string;
  name: string;
  description: string | null;
  angular_path: string | null;
  react_path: string | null;
  wave: Wave;
  status: ComponentStatus;
  priority: number;
  assigned_to: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  description?: string;
  angular_path?: string;
  wave: Wave;
  priority: number;
  assigned_to?: string;
}
export interface ComponentUpdate {
  name?: string;
  description?: string;
  angular_path?: string;
  react_path?: string;
  wave?: Wave;
  status?: ComponentStatus;
  priority?: number;
  assigned_to?: string;
  notes?: string;
}
export interface ComponentListParams {
  search?: string;
  status?: ComponentStatus;
  wave?: Wave;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface ComponentListResponse {
  items: ComponentResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface TestResultResponse {
  id: string;
  component_id: string;
  component_name: string;
  test_type: TestType;
  result: TestResult;
  tests_passed: number;
  tests_failed: number;
  tests_skipped: number;
  coverage: number | null;
  duration_seconds: number | null;
  error_log: string | null;
  executed_at: string;
  created_at: string;
  updated_at: string;
}
export interface TestResultCreate {
  component_id: string;
  test_type: TestType;
  result: TestResult;
  tests_passed: number;
  tests_failed: number;
  tests_skipped?: number;
  coverage?: number;
  duration_seconds?: number;
  error_log?: string;
}
export interface TestResultListParams {
  component_id?: string;
  test_type?: TestType;
  result?: TestResult;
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
}
export interface DefectResponse {
  id: string;
  defect_number: string;
  title: string;
  description: string | null;
  component_id: string;
  component_name: string;
  severity: Severity;
  status: DefectStatus;
  steps_to_reproduce: string | null;
  resolution: string | null;
  reported_by: string | null;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
}
export interface DefectCreate {
  title: string;
  description?: string;
  component_id: string;
  severity: Severity;
  steps_to_reproduce?: string;
  reported_by?: string;
}
export interface DefectUpdate {
  title?: string;
  description?: string;
  severity?: Severity;
  status?: DefectStatus;
  steps_to_reproduce?: string;
  resolution?: string;
  assigned_to?: string;
}
export interface DefectListParams {
  search?: string;
  component_id?: string;
  severity?: Severity;
  status?: DefectStatus;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface DefectListResponse {
  items: DefectResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardSummary {
  total_components: number;
  components_by_status: {
    pending: number;
    in_progress: number;
    testing: number;
    completed: number;
    blocked: number;
  };
  components_by_wave: {
    alpha: number;
    beta: number;
    rc: number;
    ga: number;
  };
  total_defects: number;
  open_defects: number;
  critical_defects: number;
  average_coverage: number;
  recent_test_results: TestResultResponse[];
}