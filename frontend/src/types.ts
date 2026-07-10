export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface PaginationInfo {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface UserSummary {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  avatar_url: string | null;
}

export interface ProjectSummary {
  id: string;
  name: string;
  status: 'planning' | 'active' | 'on_hold' | 'completed' | 'cancelled';
}

export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  status: 'planning' | 'active' | 'on_hold' | 'completed' | 'cancelled';
  owner: UserSummary;
  due_date: string | null;
  budget: number | null;
  task_count: number;
  completed_tasks: number;
  progress_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreateRequest {
  name: string;
  description?: string | null;
  status?: 'planning' | 'active' | 'on_hold' | 'completed' | 'cancelled';
  owner_id: string;
  due_date?: string | null;
  budget?: number | null;
}

export interface ProjectUpdateRequest {
  name?: string;
  description?: string | null;
  status?: 'planning' | 'active' | 'on_hold' | 'completed' | 'cancelled';
  due_date?: string | null;
  budget?: number | null;
}

export interface TaskResponse {
  id: string;
  title: string;
  description: string | null;
  status: 'todo' | 'in_progress' | 'review' | 'done';
  priority: 'low' | 'medium' | 'high' | 'critical';
  project: ProjectSummary;
  assignee: UserSummary | null;
  due_date: string | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface TaskCreateRequest {
  title: string;
  description?: string | null;
  status?: 'todo' | 'in_progress' | 'review' | 'done';
  priority?: 'low' | 'medium' | 'high' | 'critical';
  project_id: string;
  assignee_id?: string | null;
  due_date?: string | null;
  estimated_hours?: number | null;
}

export interface TaskUpdateRequest {
  title?: string;
  description?: string | null;
  status?: 'todo' | 'in_progress' | 'review' | 'done';
  priority?: 'low' | 'medium' | 'high' | 'critical';
  assignee_id?: string | null;
  due_date?: string | null;
  estimated_hours?: number | null;
  actual_hours?: number | null;
}

export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: 'admin' | 'project_manager' | 'developer' | 'viewer';
  is_active: boolean;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserCreateRequest {
  email: string;
  first_name: string;
  last_name: string;
  role: 'admin' | 'project_manager' | 'developer' | 'viewer';
  is_active?: boolean;
}

export interface UserUpdateRequest {
  first_name?: string;
  last_name?: string;
  role?: 'admin' | 'project_manager' | 'developer' | 'viewer';
  is_active?: boolean;
}

export interface ProjectListParams {
  search?: string;
  status?: 'planning' | 'active' | 'on_hold' | 'completed' | 'cancelled';
  owner_id?: string;
  page?: number;
  page_size?: number;
  sort_by?: 'name' | 'status' | 'created_at' | 'due_date';
  order?: 'asc' | 'desc';
}

export interface ProjectListResponse {
  data: ProjectResponse[];
  pagination: PaginationInfo;
}

export interface TaskListParams {
  search?: string;
  project_id?: string;
  assignee_id?: string;
  status?: 'todo' | 'in_progress' | 'review' | 'done';
  priority?: 'low' | 'medium' | 'high' | 'critical';
  page?: number;
  page_size?: number;
  sort_by?: 'title' | 'priority' | 'status' | 'due_date' | 'created_at';
  order?: 'asc' | 'desc';
}

export interface TaskListResponse {
  data: TaskResponse[];
  pagination: PaginationInfo;
}

export interface UserListParams {
  search?: string;
  role?: 'admin' | 'project_manager' | 'developer' | 'viewer';
  page?: number;
  page_size?: number;
}

export interface UserListResponse {
  data: UserResponse[];
  pagination: PaginationInfo;
}

export interface HealthResponse {
  status: string;
}

export const PROJECT_STATUS_OPTIONS = ['planning', 'active', 'on_hold', 'completed', 'cancelled'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'review', 'done'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];

export const USER_ROLE_OPTIONS = ['admin', 'project_manager', 'developer', 'viewer'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];

export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];

export const PROJECT_SORT_OPTIONS = ['name', 'status', 'created_at', 'due_date'] as const;
export type ProjectSortBy = typeof PROJECT_SORT_OPTIONS[number];

export const TASK_SORT_OPTIONS = ['title', 'priority', 'status', 'due_date', 'created_at'] as const;
export type TaskSortBy = typeof TASK_SORT_OPTIONS[number];