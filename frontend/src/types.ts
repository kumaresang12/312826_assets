export interface UserProfileResponse {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url: string | null;
}
export interface HealthCheckResponse {
  status: string;
}
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}
export const TASK_STATUS_OPTIONS = ['review', 'completed', 'input_required', 'approval'] as const;
export type TaskStatusEnum = typeof TASK_STATUS_OPTIONS[number];
export interface PaginationInfo {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface TaskResponse {
  id: string;
  task_name: string;
  step_id: string;
  step_name: string;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
  assigned_user_id?: string;
  status: TaskStatusEnum;
  due_date?: string | null;
  created_at: string;
  updated_at: string;
}
export interface StepWithTasks {
  id: string;
  step_name: string;
  tasks: TaskResponse[];
}
export interface ProjectWithSteps {
  id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  steps: StepWithTasks[];
}
export interface ClientWithProjects {
  id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: ProjectWithSteps[];
}
export interface WorklistResponse {
  clients: ClientWithProjects[];
  tasks: TaskResponse[];
  pagination: PaginationInfo;
  total_tasks: number;
  total_clients: number;
}
export interface WorklistSummaryResponse {
  total_tasks: number;
  total_clients: number;
  tasks_by_status: {
    review?: number;
    completed?: number;
    input_required?: number;
    approval?: number;
  };
}
export interface FilterOption {
  id: string;
  name: string;
  count: number;
}
export interface StatusFilterOption {
  value: TaskStatusEnum;
  label: string;
  count: number;
}
export interface FilterOptionsResponse {
  clients: FilterOption[];
  projects: FilterOption[];
  statuses: StatusFilterOption[];
}
export interface WorklistParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  status?: TaskStatusEnum;
  view?: 'hierarchical' | 'flat';
  page?: number;
  page_size?: number;
  sort_by?: string;
  order?: 'asc' | 'desc';
}