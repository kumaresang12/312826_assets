export const APPLICATION_STATUS_OPTIONS = ['not_started', 'in_progress', 'testing', 'deployed', 'completed'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['pending', 'in_progress', 'blocked', 'completed', 'cancelled'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'e2e', 'performance', 'accessibility'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const TEST_RESULT_STATUS_OPTIONS = ['passed', 'failed', 'skipped'] as const;
export type TestResultStatus = typeof TEST_RESULT_STATUS_OPTIONS[number];
export interface ApplicationResponse {
  id: string;
  name: string;
  description: string | null;
  wave: number;
  status: ApplicationStatus;
  tech_lead: string | null;
  progress_percent: number;
  target_bundle_size_kb: number | null;
  target_lighthouse_score: number | null;
  current_bundle_size_kb: number | null;
  current_lighthouse_score: number | null;
  rollout_percentage: number;
  created_at: string;
  updated_at: string;
}
export interface ApplicationCreate {
  name: string;
  description?: string;
  wave: number;
  tech_lead?: string;
  target_bundle_size_kb?: number;
  target_lighthouse_score?: number;
}
export interface ApplicationUpdate {
  name?: string;
  description?: string;
  wave?: number;
  status?: ApplicationStatus;
  tech_lead?: string;
  progress_percent?: number;
  target_bundle_size_kb?: number;
  target_lighthouse_score?: number;
  current_bundle_size_kb?: number;
  current_lighthouse_score?: number;
  rollout_percentage?: number;
}
export interface ApplicationListParams {
  search?: string;
  status?: ApplicationStatus;
  wave?: number;
  sort_by?: 'name' | 'status' | 'wave' | 'progress' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ApplicationListResponse {
  items: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TaskResponse {
  id: string;
  task_number: string;
  application_id: string;
  application_name: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assignee: string | null;
  due_date: string | null;
  is_overdue: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface TaskCreate {
  application_id: string;
  title: string;
  description?: string;
  priority?: TaskPriority;
  assignee?: string;
  due_date?: string;
}
export interface TaskUpdate {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee?: string;
  due_date?: string;
  notes?: string;
}
export interface TaskListParams {
  search?: string;
  application_id?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee?: string;
  sort_by?: 'title' | 'status' | 'priority' | 'due_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TaskListResponse {
  items: TaskResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TestResultResponse {
  id: string;
  application_id: string;
  application_name: string;
  test_type: TestType;
  status: TestResultStatus;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  skipped_tests: number;
  coverage_percent: number | null;
  execution_time_seconds: number | null;
  notes: string | null;
  executed_at: string;
  created_at: string;
}
export interface TestResultCreate {
  application_id: string;
  test_type: TestType;
  status: TestResultStatus;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  skipped_tests?: number;
  coverage_percent?: number;
  execution_time_seconds?: number;
  notes?: string;
}
export interface TestResultListParams {
  application_id?: string;
  test_type?: TestType;
  status?: TestResultStatus;
  sort_by?: 'test_type' | 'status' | 'coverage' | 'executed_at' | 'created_at';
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
export interface DashboardSummary {
  total_applications: number;
  applications_by_status: {
    not_started: number;
    in_progress: number;
    testing: number;
    deployed: number;
    completed: number;
  };
  total_tasks: number;
  tasks_by_status: {
    pending: number;
    in_progress: number;
    blocked: number;
    completed: number;
    cancelled: number;
  };
  overdue_tasks: number;
  average_progress_percent: number;
  recent_test_pass_rate: number | null;
}