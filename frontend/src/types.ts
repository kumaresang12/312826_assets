export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}
export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['pending', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export interface Task {
  id: string;
  client_name: string;
  project_name: string;
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
  assigned_at: string;
  project_id?: string;
  step_id?: string;
  journey_id?: string | null;
  created_at: string;
  updated_at: string;
}
export interface TaskStatusUpdate {
  status: TaskStatus;
}
export interface Pagination {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface TaskListResponse {
  items: Task[];
  pagination: Pagination;
}
export interface ClientGroup {
  client_name: string;
  projects: ProjectGroup[];
  total_tasks: number;
}
export interface ProjectGroup {
  project_name: string;
  tasks: Task[];
  total_tasks: number;
}
export interface GroupedTasksResponse {
  clients: ClientGroup[];
  total_tasks: number;
}
export interface FilterOptions {
  clients: string[];
  projects: string[];
  task_types: TaskType[];
}
export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'on_hold', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export interface Project {
  id: string;
  name: string;
  client_name: string;
  description: string | null;
  status: ProjectStatus;
  start_date?: string | null;
  end_date?: string | null;
  created_at: string;
  updated_at: string;
}
export interface ProjectCreate {
  name: string;
  client_name: string;
  description?: string | null;
  status: ProjectStatus;
  start_date?: string | null;
  end_date?: string | null;
}
export interface ProjectUpdate {
  name?: string;
  client_name?: string;
  description?: string | null;
  status?: ProjectStatus;
  start_date?: string | null;
  end_date?: string | null;
}
export interface ProjectListResponse {
  items: Project[];
  pagination: Pagination;
}
export interface DashboardStats {
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  total_projects: number;
  active_projects: number;
  tasks_by_type?: {
    Review?: number;
    Approval?: number;
    'Input Required'?: number;
  };
}
export const FAVORITE_ITEM_TYPE_OPTIONS = ['project', 'task', 'chat'] as const;
export type FavoriteItemType = typeof FAVORITE_ITEM_TYPE_OPTIONS[number];
export interface Favorite {
  id: string;
  item_type: FavoriteItemType;
  item_id: string;
  item_name: string;
  created_at: string;
}
export interface FavoriteCreate {
  item_type: FavoriteItemType;
  item_id: string;
  item_name: string;
}
export interface FavoriteListResponse {
  items: Favorite[];
  pagination: Pagination;
}
export interface TaskListParams {
  search?: string;
  client_name?: string[];
  project_name?: string[];
  task_type?: TaskType[];
  status?: TaskStatus;
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
  view?: 'flat' | 'grouped';
}
export interface GroupedTasksParams {
  search?: string;
  client_name?: string[];
  project_name?: string[];
  task_type?: TaskType[];
}
export interface ProjectListParams {
  search?: string;
  client_name?: string;
  page?: number;
  page_size?: number;
}
export interface FavoriteListParams {
  page?: number;
  page_size?: number;
}