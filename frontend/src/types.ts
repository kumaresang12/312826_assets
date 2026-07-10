export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface PaginationMeta {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
  has_more: boolean;
}

export const PROJECT_STATUS_OPTIONS = ['ACTIVE', 'COMPLETED', 'ARCHIVED'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export interface ProjectRequest {
  name: string;
  description?: string | null;
  status?: ProjectStatus;
  owner_id: string;
  start_date?: string | null;
  end_date?: string | null;
}

export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  owner_id: string;
  owner: UserResponse;
  start_date: string | null;
  end_date: string | null;
  task_count: number;
  created_at: string;
  updated_at: string;
}

export interface CreateProjectInput {
  name: string;
  description?: string | null;
  status: ProjectStatus;
  owner_id: string;
  start_date?: string | null;
  end_date?: string | null;
}

export interface UpdateProjectInput {
  name: string;
  description?: string | null;
  status: ProjectStatus;
  owner_id: string;
  start_date?: string | null;
  end_date?: string | null;
}

export const TASK_STATUS_OPTIONS = ['TODO', 'IN_PROGRESS', 'DONE', 'CANCELLED'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export interface TaskRequest {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: Priority;
  project_id: string;
  assigned_to_id?: string | null;
  due_date?: string | null;
  estimated_hours?: number | null;
}

export interface TaskResponse {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: Priority;
  project_id: string;
  project: ProjectResponse;
  assigned_to_id: string | null;
  assigned_to: UserResponse | null;
  due_date: string | null;
  estimated_hours: number | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateTaskInput {
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: Priority;
  project_id: string;
  assigned_to_id?: string | null;
  due_date?: string | null;
  estimated_hours?: number | null;
}

export interface UpdateTaskInput {
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: Priority;
  project_id: string;
  assigned_to_id?: string | null;
  due_date?: string | null;
  estimated_hours?: number | null;
}

export const ROLE_OPTIONS = ['ADMIN', 'PROJECT_MANAGER', 'DEVELOPER', 'VIEWER'] as const;
export type Role = typeof ROLE_OPTIONS[number];

export interface UserRequest {
  name: string;
  email: string;
  password: string;
  role?: Role;
}

export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: Role;
  created_at: string;
  updated_at: string;
}

export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  role: Role;
}

export interface UpdateUserInput {
  name: string;
  email: string;
  password: string;
  role: Role;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  user: UserResponse;
}

export interface HealthResponse {
  status: string;
}

export interface ProjectListParams {
  name?: string;
  status?: ProjectStatus;
  owner_id?: string;
  page?: number;
  page_size?: number;
  sort_by?: 'name' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
}

export interface ProjectListResponse {
  data: ProjectResponse[];
  meta: PaginationMeta;
}

export interface TaskListParams {
  title?: string;
  status?: TaskStatus;
  priority?: Priority;
  project_id?: string;
  assigned_to_id?: string;
  due_date_from?: string;
  due_date_to?: string;
  page?: number;
  page_size?: number;
  sort_by?: 'title' | 'priority' | 'due_date' | 'created_at';
  order?: 'asc' | 'desc';
}

export interface TaskListResponse {
  data: TaskResponse[];
  meta: PaginationMeta;
}

export interface UserListParams {
  name?: string;
  email?: string;
  role?: Role;
  page?: number;
  page_size?: number;
  sort_by?: 'name' | 'email' | 'created_at';
  order?: 'asc' | 'desc';
}

export interface UserListResponse {
  data: UserResponse[];
  meta: PaginationMeta;
}