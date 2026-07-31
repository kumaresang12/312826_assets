export const WAVE_STATUS_OPTIONS = ['planned', 'in_progress', 'completed', 'blocked'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];

export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'testing', 'verified'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];

export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];

export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'e2e', 'visual'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];

export interface WaveResponse {
  id: string;
  name: string;
  description?: string;
  start_date: string;
  end_date: string;
  status: WaveStatus;
  target_component_count?: number;
  migrated_component_count?: number;
  created_at: string;
  updated_at: string;
}

export interface WaveCreate {
  name: string;
  description?: string;
  start_date: string;
  end_date: string;
  status?: WaveStatus;
  target_component_count?: number;
}

export interface WaveUpdate {
  name?: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  status?: WaveStatus;
  target_component_count?: number;
}

export interface WaveListResponse {
  items: WaveResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface WaveListParams {
  status?: WaveStatus;
  sort_by?: 'name' | 'start_date' | 'end_date' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ComponentResponse {
  id: string;
  name: string;
  angular_path: string;
  react_path?: string;
  complexity: Complexity;
  status: ComponentStatus;
  wave_id?: string;
  wave_name?: string;
  estimated_hours?: number;
  actual_hours?: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface ComponentCreate {
  name: string;
  angular_path: string;
  react_path?: string;
  complexity: Complexity;
  status?: ComponentStatus;
  wave_id?: string;
  estimated_hours?: number;
  notes?: string;
}

export interface ComponentUpdate {
  name?: string;
  angular_path?: string;
  react_path?: string;
  complexity?: Complexity;
  status?: ComponentStatus;
  wave_id?: string;
  estimated_hours?: number;
  actual_hours?: number;
  notes?: string;
}

export interface ComponentListResponse {
  items: ComponentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ComponentListParams {
  search?: string;
  wave_id?: string;
  status?: ComponentStatus;
  complexity?: Complexity;
  sort_by?: 'name' | 'status' | 'complexity' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface TestResultResponse {
  id: string;
  component_id: string;
  component_name?: string;
  test_type: TestType;
  total_tests: number;
  passed_tests: number;
  failed_tests?: number;
  coverage_percent?: number;
  passed?: boolean;
  run_date: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface TestResultCreate {
  component_id: string;
  test_type: TestType;
  total_tests: number;
  passed_tests: number;
  coverage_percent?: number;
  run_date?: string;
  notes?: string;
}

export interface TestResultListResponse {
  items: TestResultResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TestResultListParams {
  component_id?: string;
  test_type?: TestType;
  passed?: boolean;
  sort_by?: 'run_date' | 'coverage_percent' | 'test_type';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface DashboardSummary {
  total_waves: number;
  waves_completed: number;
  waves_in_progress: number;
  total_components: number;
  components_migrated: number;
  components_verified: number;
  components_pending: number;
  overall_progress_percent: number;
  avg_unit_coverage: number;
  avg_integration_coverage: number;
  avg_e2e_coverage: number;
  total_estimated_hours: number;
  total_actual_hours: number;
}