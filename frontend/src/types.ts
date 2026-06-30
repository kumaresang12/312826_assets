export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'done'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];
export interface Project {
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
export interface ProjectCreate {
  name: string;
  description?: string | null;
  status?: ProjectStatus;
  due_date?: string | null;
}
export interface ProjectUpdate {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
  due_date?: string | null;
}
export interface ProjectListResponse {
  items: Project[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ProjectListParams {
  search?: string;
  status?: ProjectStatus;
  sort_by?: 'name' | 'created_at' | 'due_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  project_id: string | null;
  project_name: string | null;
  due_date: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface TaskCreate {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  project_id?: string | null;
  due_date?: string | null;
}
export interface TaskUpdate {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  project_id?: string | null;
  due_date?: string | null;
}
export interface TaskListResponse {
  items: Task[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TaskListParams {
  search?: string;
  project_id?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  sort_by?: 'title' | 'created_at' | 'due_date' | 'priority';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DashboardStats {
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