export const WAVE_STATUS_OPTIONS = ['planned', 'in_progress', 'completed', 'blocked'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];
export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'completed', 'blocked'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'accessibility', 'performance'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const TEST_STATUS_OPTIONS = ['passed', 'failed', 'skipped'] as const;
export type TestStatus = typeof TEST_STATUS_OPTIONS[number];
export interface WaveResponse {
  id: string;
  name: string;
  description: string | null;
  start_date: string;
  end_date: string;
  status: WaveStatus;
  component_count: number;
  completed_count: number;
  created_at: string;
  updated_at: string;
}
export interface WaveCreate {
  name: string;
  description?: string;
  start_date: string;
  end_date: string;
  status?: WaveStatus;
}
export interface WaveUpdate {
  name?: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  status?: WaveStatus;
}
export interface WaveListParams {
  search?: string;
  status?: WaveStatus;
  sort_by?: 'name' | 'start_date' | 'end_date' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface WaveListResponse {
  items: WaveResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ComponentResponse {
  id: string;
  name: string;
  description: string | null;
  angular_path: string;
  react_path: string | null;
  complexity: Complexity;
  wave_id: string | null;
  wave_name: string | null;
  dependencies: string | null;
  status: ComponentStatus;
  test_coverage: number;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  description?: string;
  angular_path: string;
  react_path?: string;
  complexity: Complexity;
  wave_id?: string | null;
  dependencies?: string;
  status?: ComponentStatus;
}
export interface ComponentUpdate {
  name?: string;
  description?: string;
  angular_path?: string;
  react_path?: string;
  complexity?: Complexity;
  wave_id?: string | null;
  dependencies?: string;
  status?: ComponentStatus;
  test_coverage?: number;
}
export interface ComponentListParams {
  search?: string;
  wave_id?: string;
  status?: ComponentStatus;
  complexity?: Complexity;
  sort_by?: 'name' | 'complexity' | 'status' | 'test_coverage' | 'created_at';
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
export interface TestResultResponse {
  id: string;
  component_id: string;
  component_name: string;
  test_type: TestType;
  status: TestStatus;
  executed_at: string;
  duration_ms: number | null;
  error_message: string | null;
  coverage_percent: number | null;
  created_at: string;
}
export interface TestResultCreate {
  component_id: string;
  test_type: TestType;
  status: TestStatus;
  executed_at: string;
  duration_ms?: number;
  error_message?: string;
  coverage_percent?: number;
}
export interface TestResultListParams {
  component_id?: string;
  test_type?: TestType;
  status?: TestStatus;
  sort_by?: 'test_type' | 'status' | 'executed_at' | 'created_at';
  order?: 'asc' | 'desc';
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
export interface DashboardStats {
  total_waves: number;
  active_waves: number;
  total_components: number;
  completed_components: number;
  in_progress_components: number;
  blocked_components: number;
  average_test_coverage: number;
  total_tests_run: number;
  tests_passed: number;
  tests_failed: number;
}