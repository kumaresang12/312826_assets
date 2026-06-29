export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'on_hold', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'review', 'done'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];
export const PROJECT_SORT_OPTIONS = ['name', 'created_at', 'due_date', 'status'] as const;
export type ProjectSortBy = typeof PROJECT_SORT_OPTIONS[number];
export const TASK_SORT_OPTIONS = ['title', 'created_at', 'due_date', 'priority', 'status'] as const;
export type TaskSortBy = typeof TASK_SORT_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof ORDER_OPTIONS[number];

export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  due_date: string | null;
  task_count: number;
  completed_task_count: number;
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

export interface ProjectCreateRequest {
  name: string;
  description?: string;
  status?: ProjectStatus;
  due_date?: string | null;
}

export interface ProjectUpdateRequest {
  name?: string;
  description?: string;
  status?: ProjectStatus;
  due_date?: string | null;
}

export interface ProjectListParams {
  search?: string;
  status?: ProjectStatus;
  sort_by?: ProjectSortBy;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface TaskResponse {
  id: string;
  title: string;
  description: string | null;
  project_id: string;
  project_name: string;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface TaskListResponse {
  items: TaskResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface TaskCreateRequest {
  title: string;
  description?: string;
  project_id: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_date?: string | null;
}

export interface TaskUpdateRequest {
  title?: string;
  description?: string;
  project_id?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_date?: string | null;
}

export interface TaskListParams {
  search?: string;
  project_id?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  sort_by?: TaskSortBy;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface DashboardStatsResponse {
  total_projects: number;
  active_projects: number;
  total_tasks: number;
  tasks_todo: number;
  tasks_in_progress: number;
  tasks_done: number;
  overdue_tasks: number;
}

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}