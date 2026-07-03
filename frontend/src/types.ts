export const PROJECT_STATUS_OPTIONS = ['active', 'on_hold', 'completed', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'done'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];
export const SORT_BY_OPTIONS = ['name', 'status', 'created_at', 'updated_at'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface ProjectCreateRequest {
  name: string;
  description?: string | null;
  status?: ProjectStatus;
}
export interface ProjectUpdateRequest {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
}
export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  task_count?: number;
  created_at: string;
  updated_at: string;
}
export interface ProjectListResponse {
  items: ProjectResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ProjectListParams {
  search?: string;
  status?: ProjectStatus;
  sort_by?: SortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface TaskCreateRequest {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_date?: string | null;
}
export interface TaskUpdateRequest {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_date?: string | null;
}
export interface TaskResponse {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  is_overdue?: boolean;
  created_at: string;
  updated_at: string;
}
export interface TaskWithProjectResponse {
  id: string;
  project_id: string;
  project_name: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  is_overdue?: boolean;
  created_at: string;
  updated_at: string;
}
export interface TaskListParams {
  status?: TaskStatus;
  priority?: TaskPriority;
}
export interface DashboardStatsResponse {
  total_projects: number;
  active_projects: number;
  completed_projects: number;
  total_tasks: number;
  tasks_todo: number;
  tasks_in_progress: number;
  tasks_done: number;
  overdue_tasks: number;
}