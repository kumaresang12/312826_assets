export const STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'tested', 'deployed'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const WAVE_OPTIONS = ['foundation', 'core_migration', 'feature_parity', 'optimization', 'launch_prep'] as const;
export type Wave = typeof WAVE_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'e2e', 'visual', 'accessibility'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const SEVERITY_OPTIONS = ['critical', 'major', 'minor', 'trivial'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];
export interface ComponentResponse {
  id: string;
  name: string;
  description: string | null;
  angular_path: string;
  react_path: string | null;
  wave: Wave;
  status: Status;
  complexity: Complexity | null;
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
  wave: Wave;
  status?: Status;
  complexity?: Complexity;
  assignee?: string;
  notes?: string;
}
export interface ComponentUpdate {
  name?: string;
  description?: string;
  angular_path?: string;
  react_path?: string;
  wave?: Wave;
  status?: Status;
  complexity?: Complexity;
  assignee?: string;
  notes?: string;
}
export interface ComponentListParams {
  search?: string;
  status?: Status;
  wave?: Wave;
  sort_by?: 'name' | 'status' | 'wave' | 'created_at' | 'updated_at';
  order?: SortOrder;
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
  tests_total: number;
  tests_passed: number;
  tests_failed: number;
  coverage: number | null;
  passed: boolean;
  run_at: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface TestResultCreate {
  component_id: string;
  test_type: TestType;
  tests_total: number;
  tests_passed: number;
  coverage?: number;
  run_at?: string;
  notes?: string;
}
export interface TestResultListParams {
  component_id?: string;
  test_type?: TestType;
  passed?: boolean;
  sort_by?: 'test_type' | 'coverage' | 'run_at' | 'created_at';
  order?: SortOrder;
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
export interface DefectResponse {
  id: string;
  defect_number: string;
  title: string;
  description: string | null;
  component_id: string | null;
  component_name: string | null;
  severity: Severity;
  status: DefectStatus;
  assignee: string | null;
  steps_to_reproduce: string | null;
  expected_behavior: string | null;
  actual_behavior: string | null;
  resolution: string | null;
  created_at: string;
  updated_at: string;
}
export interface DefectCreate {
  title: string;
  description?: string;
  component_id?: string;
  severity: Severity;
  status?: DefectStatus;
  assignee?: string;
  steps_to_reproduce?: string;
  expected_behavior?: string;
  actual_behavior?: string;
}
export interface DefectUpdate {
  title?: string;
  description?: string;
  component_id?: string;
  severity?: Severity;
  status?: DefectStatus;
  assignee?: string;
  steps_to_reproduce?: string;
  expected_behavior?: string;
  actual_behavior?: string;
  resolution?: string;
}
export interface DefectListParams {
  search?: string;
  component_id?: string;
  severity?: Severity;
  status?: DefectStatus;
  sort_by?: 'title' | 'severity' | 'status' | 'created_at' | 'updated_at';
  order?: SortOrder;
  page?: number;
  page_size?: number;
}
export interface DefectListResponse {
  items: DefectResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_components: number;
  components_by_status: {
    pending: number;
    in_progress: number;
    migrated: number;
    tested: number;
    deployed: number;
  };
  components_by_wave: {
    foundation: number;
    core_migration: number;
    feature_parity: number;
    optimization: number;
    launch_prep: number;
  };
  total_defects: number;
  open_defects: number;
  critical_defects: number;
  average_unit_coverage: number;
  average_integration_coverage: number;
  migration_progress_percent: number;
}