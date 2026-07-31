export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'verified'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const MODULE_OPTIONS = ['feature', 'shared', 'core', 'routing', 'pipes'] as const;
export type Module = typeof MODULE_OPTIONS[number];
export const WAVE_OPTIONS = [1, 2, 3] as const;
export type Wave = typeof WAVE_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'e2e'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const TEST_STATUS_OPTIONS = ['pending', 'passing', 'failing', 'skipped'] as const;
export type TestStatus = typeof TEST_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['p1', 'p2', 'p3', 'p4'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];

export interface Component {
  id: string;
  name: string;
  description: string | null;
  module: Module;
  status: ComponentStatus;
  wave: Wave;
  angular_path: string;
  react_path: string | null;
  complexity: Complexity;
  assignee: string | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ComponentCreate {
  name: string;
  description?: string;
  module: Module;
  status?: ComponentStatus;
  wave: Wave;
  angular_path: string;
  react_path?: string;
  complexity: Complexity;
  assignee?: string;
  estimated_hours?: number;
  notes?: string;
}

export interface ComponentUpdate {
  name?: string;
  description?: string;
  module?: Module;
  status?: ComponentStatus;
  wave?: Wave;
  angular_path?: string;
  react_path?: string;
  complexity?: Complexity;
  assignee?: string;
  estimated_hours?: number;
  actual_hours?: number;
  notes?: string;
}

export interface ComponentListParams {
  search?: string;
  status?: ComponentStatus;
  module?: Module;
  wave?: number;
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
  total_pages: number;
}

export interface TestSuite {
  id: string;
  name: string;
  description: string | null;
  type: TestType;
  status: TestStatus;
  component_id: string | null;
  component_name: string | null;
  test_count: number;
  passed_count: number;
  failed_count: number;
  coverage_percent: number;
  last_run_at: string | null;
  file_path: string;
  created_at: string;
  updated_at: string;
}

export interface TestSuiteCreate {
  name: string;
  description?: string;
  type: TestType;
  status?: TestStatus;
  component_id?: string;
  test_count?: number;
  passed_count?: number;
  failed_count?: number;
  coverage_percent?: number;
  file_path: string;
}

export interface TestSuiteUpdate {
  name?: string;
  description?: string;
  type?: TestType;
  status?: TestStatus;
  component_id?: string;
  test_count?: number;
  passed_count?: number;
  failed_count?: number;
  coverage_percent?: number;
  last_run_at?: string;
  file_path?: string;
}

export interface TestSuiteListParams {
  search?: string;
  type?: TestType;
  status?: TestStatus;
  component_id?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface TestSuiteListResponse {
  items: TestSuite[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface Defect {
  id: string;
  defect_number: string;
  title: string;
  description: string;
  priority: Priority;
  status: DefectStatus;
  component_id: string | null;
  component_name: string | null;
  reporter: string;
  assignee: string | null;
  resolution: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DefectCreate {
  title: string;
  description: string;
  priority: Priority;
  status?: DefectStatus;
  component_id?: string;
  reporter: string;
  assignee?: string;
}

export interface DefectUpdate {
  title?: string;
  description?: string;
  priority?: Priority;
  status?: DefectStatus;
  component_id?: string;
  assignee?: string;
  resolution?: string;
}

export interface DefectListParams {
  search?: string;
  priority?: Priority;
  status?: DefectStatus;
  component_id?: string;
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
  total_pages: number;
}

export interface DashboardStats {
  total_components: number;
  components_by_status: {
    pending: number;
    in_progress: number;
    migrated: number;
    verified: number;
  };
  components_by_wave: {
    wave_1: number;
    wave_2: number;
    wave_3: number;
  };
  migration_progress_percent: number;
  total_test_suites: number;
  average_coverage: number;
  tests_by_status: {
    pending: number;
    passing: number;
    failing: number;
    skipped: number;
  };
  total_defects: number;
  open_defects: number;
  defects_by_priority: {
    p1: number;
    p2: number;
    p3: number;
    p4: number;
  };
}