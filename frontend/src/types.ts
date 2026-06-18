export const USER_ROLE_OPTIONS = ['admin', 'manager', 'member'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];
export const USER_STATUS_OPTIONS = ['active', 'inactive', 'pending'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];
export const PROJECT_STATUS_OPTIONS = ['planning', 'active', 'on_hold', 'completed', 'cancelled'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'review', 'done'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];
export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  department: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}
export interface UserCreate {
  name: string;
  email: string;
  role: UserRole;
  status?: UserStatus;
  department?: string | null;
  avatar_url?: string | null;
}
export interface UserUpdate {
  name?: string;
  email?: string;
  role?: UserRole;
  status?: UserStatus;
  department?: string | null;
  avatar_url?: string | null;
}
export interface UserListParams {
  search?: string;
  role?: UserRole;
  status?: UserStatus;
  sort_by?: 'name' | 'email' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface UserListResponse {
  items: UserResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  owner_id: string;
  owner_name: string;
  start_date: string | null;
  end_date: string | null;
  task_count: number;
  created_at: string;
  updated_at: string;
}
export interface ProjectCreate {
  name: string;
  description?: string | null;
  status?: ProjectStatus;
  owner_id: string;
  start_date?: string | null;
  end_date?: string | null;
}
export interface ProjectUpdate {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
  owner_id?: string;
  start_date?: string | null;
  end_date?: string | null;
}
export interface ProjectListParams {
  search?: string;
  status?: ProjectStatus;
  owner_id?: string;
  sort_by?: 'name' | 'status' | 'start_date' | 'created_at';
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
export interface TaskResponse {
  id: string;
  title: string;
  description: string | null;
  project_id: string;
  project_name: string;
  assignee_id: string | null;
  assignee_name: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface TaskCreate {
  title: string;
  description?: string | null;
  project_id: string;
  assignee_id?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_date?: string | null;
}
export interface TaskUpdate {
  title?: string;
  description?: string | null;
  project_id?: string;
  assignee_id?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_date?: string | null;
}
export interface TaskListParams {
  search?: string;
  project_id?: string;
  assignee_id?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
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
export interface DashboardStats {
  total_users: number;
  total_projects: number;
  total_tasks: number;
  active_projects: number;
  overdue_tasks: number;
  tasks_by_status: {
    todo: number;
    in_progress: number;
    review: number;
    done: number;
  };
  tasks_by_priority: {
    low: number;
    medium: number;
    high: number;
    urgent: number;
  };
}