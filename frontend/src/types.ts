export const PROJECT_STATUS_OPTIONS = ['planning', 'in_progress', 'testing', 'completed'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const MIGRATION_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'verified'] as const;
export type MigrationStatus = typeof MIGRATION_STATUS_OPTIONS[number];

export const TEST_RESULT_OPTIONS = ['passed', 'failed', 'pending'] as const;
export type TestResult = typeof TEST_RESULT_OPTIONS[number];

export interface ProjectResponse {
  id: string;
  name: string;
  description: string;
  cpp_source_path: string | null;
  laravel_target_path: string | null;
  status: ProjectStatus;
  progress_percentage: number;
  entity_count: number;
  test_pass_rate: number | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreate {
  name: string;
  description: string;
  cpp_source_path?: string;
  laravel_target_path?: string;
  status?: ProjectStatus;
}

export interface ProjectUpdate {
  name?: string;
  description?: string;
  cpp_source_path?: string;
  laravel_target_path?: string;
  status?: ProjectStatus;
  progress_percentage?: number;
}

export interface EntityResponse {
  id: string;
  project_id: string;
  project_name: string;
  cpp_class_name: string;
  laravel_model_name: string;
  table_name: string;
  cpp_code_snippet: string | null;
  laravel_code_snippet: string | null;
  migration_status: MigrationStatus;
  notes: string | null;
  test_count: number;
  created_at: string;
  updated_at: string;
}

export interface EntityCreate {
  project_id: string;
  cpp_class_name: string;
  laravel_model_name: string;
  table_name: string;
  cpp_code_snippet?: string;
  laravel_code_snippet?: string;
  migration_status?: MigrationStatus;
  notes?: string;
}

export interface EntityUpdate {
  cpp_class_name?: string;
  laravel_model_name?: string;
  table_name?: string;
  cpp_code_snippet?: string;
  laravel_code_snippet?: string;
  migration_status?: MigrationStatus;
  notes?: string;
}

export interface TestComparisonResponse {
  id: string;
  entity_id: string;
  entity_name: string;
  project_id: string;
  test_name: string;
  test_description: string | null;
  cpp_output: string;
  laravel_output: string;
  test_result: TestResult;
  difference_details: string | null;
  executed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TestComparisonCreate {
  entity_id: string;
  test_name: string;
  test_description?: string;
  cpp_output: string;
  laravel_output: string;
  test_result?: TestResult;
  difference_details?: string;
}

export interface TestComparisonUpdate {
  test_name?: string;
  test_description?: string;
  cpp_output?: string;
  laravel_output?: string;
  test_result?: TestResult;
  difference_details?: string;
}

export interface DashboardStats {
  total_projects: number;
  projects_in_progress: number;
  projects_completed: number;
  total_entities: number;
  entities_verified: number;
  total_tests: number;
  tests_passed: number;
  tests_failed: number;
  overall_pass_rate: number | null;
}

export interface ProjectListParams {
  search?: string;
  status?: ProjectStatus;
  sort_by?: 'name' | 'created_at' | 'progress_percentage';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface EntityListParams {
  project_id?: string;
  search?: string;
  migration_status?: MigrationStatus;
  sort_by?: 'cpp_class_name' | 'laravel_model_name' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface TestComparisonListParams {
  entity_id?: string;
  project_id?: string;
  test_result?: TestResult;
  sort_by?: 'test_name' | 'executed_at' | 'test_result';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}