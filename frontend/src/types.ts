export const PROJECT_STATUS_OPTIONS = ['planning', 'in_progress', 'testing', 'completed', 'on_hold'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['pending', 'in_progress', 'code_review', 'testing', 'completed', 'blocked'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'regression'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const TEST_RESULT_OPTIONS = ['passed', 'failed', 'error', 'skipped'] as const;
export type TestResult = typeof TEST_RESULT_OPTIONS[number];
export interface ProjectResponse {
  id: string;
  name: string;
  description: string;
  source_repository: string;
  target_repository: string;
  target_date: string | null;
  status: ProjectStatus;
  progress_percentage: number;
  total_tasks: number;
  completed_tasks: number;
  created_at: string;
  updated_at: string;
}
export interface ProjectCreate {
  name: string;
  description?: string;
  source_repository: string;
  target_repository: string;
  target_date?: string;
  status?: ProjectStatus;
}
export interface ProjectUpdate {
  name?: string;
  description?: string;
  source_repository?: string;
  target_repository?: string;
  target_date?: string;
  status?: ProjectStatus;
}
export interface ProjectListParams {
  search?: string;
  status?: ProjectStatus;
  sort_by?: 'name' | 'created_at' | 'progress_percentage' | 'target_date';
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
export interface MigrationTaskResponse {
  id: string;
  project_id: string;
  project_name: string;
  name: string;
  description: string;
  source_file_path: string;
  target_file_path: string;
  priority: Priority;
  status: TaskStatus;
  assignee: string | null;
  notes: string | null;
  test_run_count: number;
  last_test_result: TestResult | null;
  created_at: string;
  updated_at: string;
}
export interface MigrationTaskCreate {
  project_id: string;
  name: string;
  description?: string;
  source_file_path: string;
  target_file_path: string;
  priority?: Priority;
  status?: TaskStatus;
  assignee?: string;
  notes?: string;
}
export interface MigrationTaskUpdate {
  name?: string;
  description?: string;
  source_file_path?: string;
  target_file_path?: string;
  priority?: Priority;
  status?: TaskStatus;
  assignee?: string;
  notes?: string;
}
export interface MigrationTaskListParams {
  project_id?: string;
  status?: TaskStatus;
  priority?: Priority;
  search?: string;
  sort_by?: 'name' | 'created_at' | 'priority' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface MigrationTaskListResponse {
  items: MigrationTaskResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TestRunResponse {
  id: string;
  task_id: string;
  task_name: string;
  project_id: string;
  project_name: string;
  test_type: TestType;
  result: TestResult;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  duration_seconds: number | null;
  output_log: string | null;
  error_message: string | null;
  executed_at: string;
  created_at: string;
}
export interface TestRunCreate {
  task_id: string;
  test_type: TestType;
  result: TestResult;
  total_tests?: number;
  passed_tests?: number;
  failed_tests?: number;
  duration_seconds?: number;
  output_log?: string;
  error_message?: string;
}
export interface TestRunListParams {
  project_id?: string;
  task_id?: string;
  test_type?: TestType;
  result?: TestResult;
  sort_by?: 'executed_at' | 'test_type' | 'result' | 'duration_seconds';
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
export interface ProjectStats {
  project_id: string;
  total_tasks: number;
  tasks_by_status: Record<string, number>;
  tasks_by_priority: Record<string, number>;
  total_test_runs: number;
  test_runs_by_type: Record<string, number>;
  test_runs_by_result: Record<string, number>;
  overall_pass_rate: number;
}