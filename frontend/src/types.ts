export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'tested', 'deployed'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const COMPONENT_TYPE_OPTIONS = ['presentational', 'data_table', 'simple_form', 'complex_widget', 'container'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];
export const PHASE_OPTIONS = [1, 2, 3, 4] as const;
export type Phase = typeof PHASE_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'component', 'integration', 'e2e', 'visual'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const TEST_RESULT_OPTIONS = ['passed', 'failed', 'skipped'] as const;
export type TestResult = typeof TEST_RESULT_OPTIONS[number];
export const DEFECT_SEVERITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type DefectSeverity = typeof DEFECT_SEVERITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export interface Component {
  id: string;
  name: string;
  description: string | null;
  component_type: ComponentType;
  phase: number;
  status: ComponentStatus;
  angular_path: string | null;
  react_path: string | null;
  test_coverage: number | null;
  assignee: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  description?: string;
  component_type: ComponentType;
  phase: number;
  status?: ComponentStatus;
  angular_path?: string;
  react_path?: string;
  test_coverage?: number;
  assignee?: string;
  notes?: string;
}
export interface ComponentUpdate {
  name?: string;
  description?: string;
  component_type?: ComponentType;
  phase?: number;
  status?: ComponentStatus;
  angular_path?: string;
  react_path?: string;
  test_coverage?: number;
  assignee?: string;
  notes?: string;
}
export interface ComponentListParams {
  search?: string;
  status?: ComponentStatus;
  phase?: number;
  component_type?: ComponentType;
  sort_by?: string;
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
  tests_passed: number;
  tests_failed: number;
  tests_skipped: number;
  duration_ms: number | null;
  coverage_percent: number | null;
  error_log: string | null;
  executed_at: string;
  created_at: string;
  updated_at: string;
}
export interface TestRunCreate {
  component_id: string;
  test_type: TestType;
  result: TestResult;
  tests_passed: number;
  tests_failed: number;
  tests_skipped: number;
  duration_ms?: number;
  coverage_percent?: number;
  error_log?: string;
  executed_at: string;
}
export interface TestRunListParams {
  component_id?: string;
  test_type?: TestType;
  result?: TestResult;
  sort_by?: string;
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
  severity: DefectSeverity;
  status: DefectStatus;
  reported_by: string | null;
  assigned_to: string | null;
  resolution_notes: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface DefectCreate {
  component_id?: string;
  title: string;
  description?: string;
  severity: DefectSeverity;
  status?: DefectStatus;
  reported_by?: string;
  assigned_to?: string;
}
export interface DefectUpdate {
  component_id?: string;
  title?: string;
  description?: string;
  severity?: DefectSeverity;
  status?: DefectStatus;
  reported_by?: string;
  assigned_to?: string;
  resolution_notes?: string;
}
export interface DefectListParams {
  search?: string;
  component_id?: string;
  severity?: DefectSeverity;
  status?: DefectStatus;
  sort_by?: string;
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
export interface DashboardSummary {
  total_components: number;
  components_by_status: {
    pending?: number;
    in_progress?: number;
    migrated?: number;
    tested?: number;
    deployed?: number;
  };
  components_by_phase: {
    phase_1?: number;
    phase_2?: number;
    phase_3?: number;
    phase_4?: number;
  };
  total_test_runs: number;
  test_pass_rate: number;
  open_defects: number;
  defects_by_severity: {
    critical?: number;
    high?: number;
    medium?: number;
    low?: number;
  };
  average_test_coverage: number | null;
}