export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'on_hold', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'completed', 'cancelled'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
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
  description?: string;
  status?: ProjectStatus;
  due_date?: string;
}
export interface ProjectUpdate {
  name?: string;
  description?: string;
  status?: ProjectStatus;
  due_date?: string | null;
}
export interface ProjectListParams {
  search?: string;
  status?: ProjectStatus;
  sort_by?: 'name' | 'created_at' | 'due_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ProjectListResponse {
  items: Project[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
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
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  project_id?: string;
  due_date?: string;
}
export interface TaskUpdate {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  project_id?: string | null;
  due_date?: string | null;
}
export interface TaskListParams {
  search?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  project_id?: string;
  sort_by?: 'title' | 'created_at' | 'due_date' | 'priority';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TaskListResponse {
  items: Task[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_tasks: number;
  tasks_by_status: {
    todo: number;
    in_progress: number;
    completed: number;
    cancelled: number;
  };
  tasks_by_priority: {
    low: number;
    medium: number;
    high: number;
    urgent: number;
  };
  total_projects: number;
  projects_by_status: {
    active: number;
    completed: number;
    on_hold: number;
    archived: number;
  };
  overdue_tasks: number;
}