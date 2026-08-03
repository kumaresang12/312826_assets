export const STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const WAVE_OPTIONS = ['wave_1', 'wave_2', 'wave_3', 'wave_4'] as const;
export type Wave = typeof WAVE_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'e2e', 'visual', 'accessibility'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const RESULT_OPTIONS = ['passed', 'failed', 'skipped'] as const;
export type Result = typeof RESULT_OPTIONS[number];
export const METRIC_TYPE_OPTIONS = ['lighthouse', 'bundle_size', 'coverage', 'accessibility'] as const;
export type MetricType = typeof METRIC_TYPE_OPTIONS[number];
export interface ComponentResponse {
  id: string;
  name: string;
  description: string | null;
  wave: Wave;
  status: Status;
  story_points: number;
  priority: Priority;
  assignee: string | null;
  angular_path: string | null;
  react_path: string | null;
  rollout_percentage: number;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  description?: string;
  wave: Wave;
  status?: Status;
  story_points: number;
  priority?: Priority;
  assignee?: string;
  angular_path?: string;
  react_path?: string;
  rollout_percentage?: number;
}
export interface ComponentUpdate {
  name?: string;
  description?: string;
  wave?: Wave;
  status?: Status;
  story_points?: number;
  priority?: Priority;
  assignee?: string;
  angular_path?: string;
  react_path?: string;
  rollout_percentage?: number;
}
export interface ComponentListParams {
  search?: string;
  status?: Status;
  wave?: Wave;
  sort_by?: 'name' | 'story_points' | 'created_at' | 'priority';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ComponentListResponse {
  items: ComponentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TestRunResponse {
  id: string;
  component_id: string;
  component_name: string;
  test_type: TestType;
  result: Result;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  skipped_tests: number;
  coverage_percentage: number | null;
  duration_seconds: number | null;
  error_log: string | null;
  executed_at: string;
  created_at: string;
  updated_at: string;
}
export interface TestRunCreate {
  component_id: string;
  test_type: TestType;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  skipped_tests?: number;
  coverage_percentage?: number;
  duration_seconds?: number;
  error_log?: string;
}
export interface TestRunListParams {
  component_id?: string;
  test_type?: TestType;
  result?: Result;
  sort_by?: 'executed_at' | 'coverage_percentage' | 'duration_seconds';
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
export interface QualityMetricResponse {
  id: string;
  component_id: string;
  component_name: string;
  metric_type: MetricType;
  score: number;
  target_score: number | null;
  meets_target: boolean | null;
  bundle_size_kb: number | null;
  time_to_interactive_ms: number | null;
  accessibility_violations: number | null;
  notes: string | null;
  recorded_at: string;
  created_at: string;
  updated_at: string;
}
export interface QualityMetricCreate {
  component_id: string;
  metric_type: MetricType;
  score: number;
  target_score?: number;
  bundle_size_kb?: number;
  time_to_interactive_ms?: number;
  accessibility_violations?: number;
  notes?: string;
}
export interface QualityMetricListParams {
  component_id?: string;
  metric_type?: MetricType;
  sort_by?: 'recorded_at' | 'score';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface QualityMetricListResponse {
  items: QualityMetricResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardSummary {
  total_components: number;
  components_completed: number;
  components_in_progress: number;
  components_blocked: number;
  total_story_points: number;
  completed_story_points: number;
  average_test_coverage: number;
  average_lighthouse_score: number;
  rollout_progress: number;
}