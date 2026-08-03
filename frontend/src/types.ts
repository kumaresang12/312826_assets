export const STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'verified'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const PHASE_OPTIONS = ['phase_1', 'phase_2', 'phase_3', 'phase_4'] as const;
export type Phase = typeof PHASE_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'e2e'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const TEST_STATUS_OPTIONS = ['pending', 'running', 'passed', 'failed'] as const;
export type TestStatus = typeof TEST_STATUS_OPTIONS[number];
export const METRIC_TYPE_OPTIONS = ['lighthouse', 'bundle_size', 'coverage', 'performance'] as const;
export type MetricType = typeof METRIC_TYPE_OPTIONS[number];
export interface Component {
  id: string;
  name: string;
  description: string | null;
  angular_path: string;
  react_path: string | null;
  status: Status;
  phase: Phase;
  complexity: Complexity;
  estimated_hours: number | null;
  actual_hours: number | null;
  assignee: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  description?: string;
  angular_path: string;
  react_path?: string;
  status: Status;
  phase: Phase;
  complexity: Complexity;
  estimated_hours?: number;
  assignee?: string;
  notes?: string;
}
export interface ComponentUpdate {
  name?: string;
  description?: string;
  react_path?: string;
  status?: Status;
  phase?: Phase;
  complexity?: Complexity;
  estimated_hours?: number;
  actual_hours?: number;
  assignee?: string;
  notes?: string;
}
export interface ComponentListParams {
  search?: string;
  status?: Status;
  phase?: Phase;
  complexity?: Complexity;
  sort_by?: 'name' | 'status' | 'phase' | 'complexity' | 'created_at';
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
  status: TestStatus;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  coverage_percent: number | null;
  duration_seconds: number | null;
  run_date: string;
  error_log: string | null;
  created_at: string;
  updated_at: string;
}
export interface TestRunCreate {
  component_id: string;
  test_type: TestType;
  status: TestStatus;
  total_tests?: number;
  passed_tests?: number;
  failed_tests?: number;
  coverage_percent?: number;
  duration_seconds?: number;
  run_date: string;
  error_log?: string;
}
export interface TestRunUpdate {
  status?: TestStatus;
  total_tests?: number;
  passed_tests?: number;
  failed_tests?: number;
  coverage_percent?: number;
  duration_seconds?: number;
  error_log?: string;
}
export interface TestRunListParams {
  component_id?: string;
  status?: TestStatus;
  test_type?: TestType;
  sort_by?: 'run_date' | 'status' | 'coverage_percent';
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
export interface QualityMetric {
  id: string;
  component_id: string;
  component_name?: string;
  metric_type: MetricType;
  value: number;
  target_value: number | null;
  unit: string;
  passes_threshold?: boolean;
  recorded_at: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface QualityMetricCreate {
  component_id: string;
  metric_type: MetricType;
  value: number;
  target_value?: number;
  unit: string;
  recorded_at: string;
  notes?: string;
}
export interface QualityMetricListParams {
  component_id?: string;
  metric_type?: MetricType;
  sort_by?: 'recorded_at' | 'metric_type' | 'value';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface QualityMetricListResponse {
  items: QualityMetric[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardSummary {
  total_components: number;
  components_by_status: {
    pending: number;
    in_progress: number;
    migrated: number;
    verified: number;
  };
  components_by_phase: {
    phase_1: number;
    phase_2: number;
    phase_3: number;
    phase_4: number;
  };
  avg_coverage: number;
  avg_lighthouse_score: number;
  total_test_runs?: number;
  passed_test_runs?: number;
  failed_test_runs?: number;
}