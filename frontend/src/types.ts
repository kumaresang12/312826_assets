export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'verified'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];

export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];

export const TEST_TYPE_OPTIONS = ['unit', 'visual', 'e2e', 'accessibility'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];

export const TEST_RESULT_OPTIONS = ['passed', 'failed', 'skipped'] as const;
export type TestResult = typeof TEST_RESULT_OPTIONS[number];

export const WAVE_STATUS_OPTIONS = ['planned', 'active', 'completed'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];

export interface Component {
  id: string;
  name: string;
  description: string | null;
  source_library: string;
  angular_path: string;
  react_path: string | null;
  status: ComponentStatus;
  wave_number: number;
  wave_id: string | null;
  complexity: Complexity;
  test_coverage: number | null;
  visual_parity_score: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ComponentCreate {
  name: string;
  description?: string;
  source_library: string;
  angular_path: string;
  react_path?: string;
  status?: ComponentStatus;
  wave_number: number;
  wave_id?: string;
  complexity?: Complexity;
  notes?: string;
}

export interface ComponentUpdate {
  name?: string;
  description?: string;
  react_path?: string;
  status?: ComponentStatus;
  wave_number?: number;
  wave_id?: string;
  complexity?: Complexity;
  test_coverage?: number;
  visual_parity_score?: number;
  notes?: string;
}

export interface ComponentListParams {
  search?: string;
  status?: ComponentStatus;
  wave?: number;
  library?: string;
  sort_by?: 'name' | 'status' | 'wave' | 'created_at' | 'updated_at';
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
  pixel_diff_percent: number | null;
  tests_passed: number;
  tests_failed: number;
  tests_skipped: number;
  run_date: string;
  duration_seconds: number | null;
  error_log: string | null;
  created_at: string;
  updated_at: string;
}

export interface TestRunCreate {
  component_id: string;
  test_type: TestType;
  result: TestResult;
  coverage_percent?: number;
  pixel_diff_percent?: number;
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
  sort_by?: 'run_date' | 'coverage_percent' | 'test_type';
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

export interface Wave {
  id: string;
  wave_number: number;
  name: string;
  description: string | null;
  status: WaveStatus;
  start_date: string;
  target_end_date: string | null;
  actual_end_date: string | null;
  component_count: number;
  migrated_count: number;
  created_at: string;
  updated_at: string;
}

export interface WaveCreate {
  wave_number: number;
  name: string;
  description?: string;
  status?: WaveStatus;
  start_date: string;
  target_end_date?: string;
}

export interface WaveUpdate {
  name?: string;
  description?: string;
  status?: WaveStatus;
  start_date?: string;
  target_end_date?: string;
  actual_end_date?: string;
}

export interface WaveListResponse {
  items: Wave[];
  total: number;
}

export interface WaveSummary {
  wave_number: number;
  name: string;
  status: string;
  total: number;
  migrated: number;
  progress_percent: number;
}

export interface DashboardStats {
  total_components: number;
  migrated_components: number;
  verified_components: number;
  in_progress_components: number;
  pending_components: number;
  average_coverage: number;
  average_visual_parity: number;
  coverage_target_met?: boolean;
  waves_summary: WaveSummary[];
}