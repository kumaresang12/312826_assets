export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface MigrationProjectRequest {
  name: string;
  description: string;
  status?: ProjectStatus;
  target_bundle_size_kb: number;
  target_load_time_ms: number;
  current_bundle_size_kb?: number | null;
  current_load_time_ms?: number | null;
  start_date?: string | null;
  end_date?: string | null;
}

export interface MigrationProjectResponse {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  target_bundle_size_kb: number;
  target_load_time_ms: number;
  current_bundle_size_kb: number | null;
  current_load_time_ms: number | null;
  start_date: string | null;
  end_date: string | null;
  progress_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface ComponentRequest {
  project_id: string;
  name: string;
  angular_file_path: string;
  react_file_path?: string | null;
  complexity: Complexity;
  estimated_hours: number;
  actual_hours?: number | null;
  status?: ComponentStatus;
  assignee?: string | null;
  notes?: string | null;
}

export interface ComponentResponse {
  id: string;
  project_id: string;
  project_name: string;
  name: string;
  angular_file_path: string;
  react_file_path: string | null;
  complexity: Complexity;
  estimated_hours: number;
  actual_hours: number | null;
  status: ComponentStatus;
  assignee: string | null;
  notes: string | null;
  test_coverage_percentage: number | null;
  created_at: string;
  updated_at: string;
}

export interface TestCaseRequest {
  component_id: string;
  name: string;
  description?: string | null;
  test_type: TestType;
  test_code?: string | null;
  expected_result?: string | null;
  status?: TestStatus;
  error_message?: string | null;
}

export interface TestCaseResponse {
  id: string;
  component_id: string;
  component_name: string;
  project_name: string;
  name: string;
  description: string | null;
  test_type: TestType;
  test_code: string | null;
  expected_result: string | null;
  status: TestStatus;
  error_message: string | null;
  last_run_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DashboardStatsResponse {
  total_projects: number;
  active_projects: number;
  completed_projects: number;
  total_components: number;
  completed_components: number;
  average_component_completion_time: number | null;
  total_test_cases: number;
  passed_test_cases: number;
  overall_test_coverage: number | null;
  average_bundle_size_reduction: number | null;
}

export interface MigrationProjectListResponse {
  items: MigrationProjectResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ComponentListResponse {
  items: ComponentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TestCaseListResponse {
  items: TestCaseResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface MigrationProjectListParams {
  status?: ProjectStatus;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ComponentListParams {
  project_id?: string;
  status?: ComponentStatus;
  complexity?: Complexity;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface TestCaseListParams {
  component_id?: string;
  project_id?: string;
  test_type?: TestType;
  status?: TestStatus;
  search?: string;
  page?: number;
  page_size?: number;
}

export const PROJECT_STATUS_OPTIONS = ['planning', 'in-progress', 'testing', 'completed', 'on-hold'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const COMPONENT_STATUS_OPTIONS = ['not-started', 'in-progress', 'completed', 'blocked'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];

export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];

export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'e2e'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];

export const TEST_STATUS_OPTIONS = ['pending', 'passed', 'failed', 'skipped'] as const;
export type TestStatus = typeof TEST_STATUS_OPTIONS[number];

export interface CreateMigrationProjectInput {
  name: string;
  description: string;
  target_bundle_size_kb: number;
  target_load_time_ms: number;
  current_bundle_size_kb?: number;
  current_load_time_ms?: number;
  start_date?: string;
  end_date?: string;
}

export interface CreateComponentInput {
  project_id: string;
  name: string;
  angular_file_path: string;
  react_file_path?: string;
  complexity: Complexity;
  estimated_hours: number;
  assignee?: string;
  notes?: string;
}

export interface CreateTestCaseInput {
  component_id: string;
  name: string;
  description?: string;
  test_type: TestType;
  test_code?: string;
  expected_result?: string;
}

export interface UpdateMigrationProjectInput {
  name: string;
  description: string;
  status: ProjectStatus;
  target_bundle_size_kb: number;
  target_load_time_ms: number;
  current_bundle_size_kb?: number | null;
  current_load_time_ms?: number | null;
  start_date?: string | null;
  end_date?: string | null;
}

export interface UpdateComponentInput {
  project_id: string;
  name: string;
  angular_file_path: string;
  react_file_path?: string | null;
  complexity: Complexity;
  estimated_hours: number;
  actual_hours?: number | null;
  status: ComponentStatus;
  assignee?: string | null;
  notes?: string | null;
}

export interface UpdateTestCaseInput {
  component_id: string;
  name: string;
  description?: string | null;
  test_type: TestType;
  test_code?: string | null;
  expected_result?: string | null;
  status: TestStatus;
  error_message?: string | null;
}