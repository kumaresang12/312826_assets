export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'completed', 'rolled_back'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const WAVE_OPTIONS = ['alpha', 'beta', 'gamma', 'delta', 'omega'] as const;
export type Wave = typeof WAVE_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'e2e', 'visual', 'performance', 'accessibility'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const TEST_RESULT_OPTIONS = ['passed', 'failed', 'skipped', 'running'] as const;
export type TestResult = typeof TEST_RESULT_OPTIONS[number];
export const SEVERITY_OPTIONS = ['p0', 'p1', 'p2', 'p3'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed', 'wont_fix'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export interface Component {
  id: string;
  name: string;
  description: string | null;
  angular_path: string;
  react_path: string | null;
  status: ComponentStatus;
  wave: Wave;
  complexity: Complexity;
  assigned_developer: string | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  description?: string;
  angular_path: string;
  react_path?: string;
  status?: ComponentStatus;
  wave: Wave;
  complexity: Complexity;
  assigned_developer?: string;
  estimated_hours?: number;
  notes?: string;
}
export interface ComponentUpdate {
  name?: string;
  description?: string;
  angular_path?: string;
  react_path?: string;
  status?: ComponentStatus;
  wave?: Wave;
  complexity?: Complexity;
  assigned_developer?: string;
  estimated_hours?: number;
  actual_hours?: number;
  notes?: string;
}
export interface ComponentListParams {
  search?: string;
  status?: ComponentStatus;
  wave?: Wave;
  complexity?: Complexity;
  sort_by?: 'name' | 'status' | 'wave' | 'complexity' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ComponentListResponse {
  items: Component[];
  total: number;
  page: number;
  page_size: number;
}
export interface TestRun {
  id: string;
  component_id: string;
  component_name?: string;
  test_type: TestType;
  result: TestResult;
  coverage_percent: number | null;
  tests_passed: number | null;
  tests_failed: number | null;
  tests_skipped: number | null;
  duration_seconds: number | null;
  run_date: string;
  error_log: string | null;
  created_at: string;
  updated_at: string;
}
export interface TestRunCreate {
  component_id: string;
  test_type: TestType;
  result: TestResult;
  coverage_percent?: number;
  tests_passed?: number;
  tests_failed?: number;
  tests_skipped?: number;
  duration_seconds?: number;
  run_date: string;
  error_log?: string;
}
export interface TestRunUpdate {
  result?: TestResult;
  coverage_percent?: number;
  tests_passed?: number;
  tests_failed?: number;
  tests_skipped?: number;
  duration_seconds?: number;
  error_log?: string;
}
export interface TestRunListParams {
  component_id?: string;
  test_type?: TestType;
  result?: TestResult;
  sort_by?: 'run_date' | 'test_type' | 'result' | 'coverage_percent';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TestRunListResponse {
  items: TestRun[];
  total: number;
  page: number;
  page_size: number;
}
export interface Defect {
  id: string;
  defect_number: string;
  component_id: string | null;
  component_name: string | null;
  title: string;
  description: string | null;
  severity: Severity;
  status: DefectStatus;
  assigned_to: string | null;
  root_cause: string | null;
  resolution: string | null;
  created_at: string;
  updated_at: string;
}
export interface DefectCreate {
  component_id?: string;
  title: string;
  description?: string;
  severity: Severity;
  status?: DefectStatus;
  assigned_to?: string;
  root_cause?: string;
  resolution?: string;
}
export interface DefectUpdate {
  component_id?: string;
  title?: string;
  description?: string;
  severity?: Severity;
  status?: DefectStatus;
  assigned_to?: string;
  root_cause?: string;
  resolution?: string;
}
export interface DefectListParams {
  search?: string;
  component_id?: string;
  severity?: Severity;
  status?: DefectStatus;
  sort_by?: 'title' | 'severity' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DefectListResponse {
  items: Defect[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardStats {
  total_components: number;
  components_by_status: {
    pending?: number;
    in_progress?: number;
    testing?: number;
    completed?: number;
    rolled_back?: number;
  };
  components_by_wave: {
    alpha?: number;
    beta?: number;
    gamma?: number;
    delta?: number;
    omega?: number;
  };
  total_defects: number;
  open_defects: number;
  critical_defects?: number;
  avg_coverage_percent: number;
  tests_today: number;
}