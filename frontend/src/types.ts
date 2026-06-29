export const PROJECT_STATUS_OPTIONS = ['planning', 'in_progress', 'testing', 'completed', 'on_hold'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'tested', 'verified'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const COMPONENT_TYPE_OPTIONS = ['page', 'component', 'service', 'directive', 'pipe'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'e2e', 'visual_regression'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  angular_version: string;
  vue_version: string;
  status: ProjectStatus;
  progress_percent: number;
  target_date: string | null;
  repository_url: string | null;
  notes: string | null;
  total_components: number;
  migrated_components: number;
  created_at: string;
  updated_at: string;
}
export interface ProjectCreate {
  name: string;
  description?: string;
  angular_version: string;
  vue_version: string;
  target_date?: string;
  repository_url?: string;
}
export interface ProjectUpdate {
  name?: string;
  description?: string;
  status?: ProjectStatus;
  target_date?: string;
  repository_url?: string;
  notes?: string;
}
export interface ProjectListParams {
  search?: string;
  status?: ProjectStatus;
  sort_by?: 'name' | 'created_at' | 'progress_percent' | 'target_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ProjectListResponse {
  items: ProjectResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ComponentResponse {
  id: string;
  project_id: string;
  project_name: string;
  name: string;
  component_type: ComponentType;
  angular_path: string;
  vue_path: string | null;
  status: ComponentStatus;
  complexity: Complexity | null;
  dependencies: string | null;
  notes: string | null;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  project_id: string;
  name: string;
  component_type: ComponentType;
  angular_path: string;
  vue_path?: string;
  complexity?: Complexity;
  dependencies?: string;
  notes?: string;
}
export interface ComponentUpdate {
  name?: string;
  vue_path?: string;
  status?: ComponentStatus;
  complexity?: Complexity;
  dependencies?: string;
  notes?: string;
  assigned_to?: string;
}
export interface ComponentListParams {
  search?: string;
  project_id?: string;
  status?: ComponentStatus;
  component_type?: ComponentType;
  sort_by?: 'name' | 'created_at' | 'complexity' | 'status';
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
  project_id: string;
  project_name: string;
  component_id: string | null;
  component_name: string | null;
  test_type: TestType;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  coverage_percent: number | null;
  duration_seconds: number | null;
  passed: boolean;
  error_log: string | null;
  run_at: string;
  created_at: string;
}
export interface TestResultCreate {
  project_id: string;
  component_id?: string;
  test_type: TestType;
  total_tests: number;
  passed_tests: number;
  failed_tests?: number;
  coverage_percent?: number;
  duration_seconds?: number;
  error_log?: string;
}
export interface TestResultListParams {
  project_id?: string;
  component_id?: string;
  test_type?: TestType;
  passed?: boolean;
  sort_by?: 'run_at' | 'coverage_percent' | 'test_type';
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
  total_projects: number;
  active_projects: number;
  completed_projects: number;
  total_components: number;
  migrated_components: number;
  pending_components: number;
  average_coverage: number;
  recent_test_results: TestResultResponse[];
}