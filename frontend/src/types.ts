export const CATEGORY_OPTIONS = ['atom', 'molecule', 'organism'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];
export const MIGRATION_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'verified'] as const;
export type MigrationStatus = typeof MIGRATION_STATUS_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'review', 'done'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const TEST_STATUS_OPTIONS = ['passed', 'failed', 'skipped'] as const;
export type TestStatus = typeof TEST_STATUS_OPTIONS[number];
export interface ComponentResponse {
  id: string;
  name: string;
  description: string | null;
  category: Category;
  react_path: string;
  angular_path: string | null;
  migration_status: MigrationStatus;
  props_count: number;
  has_state: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  description?: string;
  category: Category;
  react_path: string;
  angular_path?: string | null;
  migration_status?: MigrationStatus;
  props_count?: number;
  has_state?: boolean;
  notes?: string | null;
}
export interface ComponentUpdate {
  name?: string;
  description?: string;
  category?: Category;
  react_path?: string;
  angular_path?: string | null;
  migration_status?: MigrationStatus;
  props_count?: number;
  has_state?: boolean;
  notes?: string | null;
}
export interface ComponentListParams {
  search?: string;
  category?: Category;
  migration_status?: MigrationStatus;
  sort_by?: 'name' | 'category' | 'migration_status' | 'created_at';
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
export interface MigrationTaskResponse {
  id: string;
  task_number: string;
  title: string;
  description: string | null;
  component_id: string;
  component_name: string;
  status: TaskStatus;
  priority: Priority;
  assignee: string | null;
  due_date: string | null;
  estimated_hours: number | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface MigrationTaskCreate {
  title: string;
  description?: string | null;
  component_id: string;
  status?: TaskStatus;
  priority?: Priority;
  assignee?: string | null;
  due_date?: string | null;
  estimated_hours?: number | null;
}
export interface MigrationTaskUpdate {
  title?: string;
  description?: string | null;
  component_id?: string;
  status?: TaskStatus;
  priority?: Priority;
  assignee?: string | null;
  due_date?: string | null;
  estimated_hours?: number | null;
}
export interface MigrationTaskListParams {
  search?: string;
  status?: TaskStatus;
  priority?: Priority;
  component_id?: string;
  sort_by?: 'title' | 'status' | 'priority' | 'due_date' | 'created_at';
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
export interface TestResultResponse {
  id: string;
  component_id: string;
  component_name: string;
  test_suite_name: string;
  status: TestStatus;
  tests_total: number;
  tests_passed: number;
  tests_failed: number;
  tests_skipped: number;
  coverage_percent: number;
  meets_threshold: boolean;
  duration_ms: number | null;
  error_log: string | null;
  run_date: string;
  created_at: string;
}
export interface TestResultCreate {
  component_id: string;
  test_suite_name: string;
  status: TestStatus;
  tests_total: number;
  tests_passed: number;
  tests_failed?: number;
  tests_skipped?: number;
  coverage_percent: number;
  duration_ms?: number | null;
  error_log?: string | null;
}
export interface TestResultListParams {
  component_id?: string;
  status?: TestStatus;
  sort_by?: 'run_date' | 'coverage_percent' | 'status';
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
  total_components: number;
  components_by_status: {
    pending: number;
    in_progress: number;
    completed: number;
    verified: number;
  };
  components_by_category: {
    atom: number;
    molecule: number;
    organism: number;
  };
  total_tasks: number;
  tasks_by_status: {
    todo: number;
    in_progress: number;
    review: number;
    done: number;
  };
  overdue_tasks_count: number;
  average_coverage_percent: number;
  components_meeting_coverage_threshold: number;
}