export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface PaginationResponse {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export const USER_ROLE_OPTIONS = ['admin', 'project_manager', 'team_lead', 'developer', 'designer'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];

export const USER_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];

export interface UserRequest {
  name: string;
  email: string;
  password?: string;
  role: UserRole;
  status?: UserStatus;
}

export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  created_at: string;
  updated_at: string;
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
  data: UserResponse[];
  pagination: PaginationResponse;
}

export const PROJECT_STATUS_OPTIONS = ['planning', 'active', 'on_hold', 'completed', 'cancelled'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const PROJECT_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type ProjectPriority = typeof PROJECT_PRIORITY_OPTIONS[number];

export interface ProjectRequest {
  name: string;
  description?: string;
  owner_id: string;
  status?: ProjectStatus;
  priority?: ProjectPriority;
  start_date?: string | null;
  end_date?: string | null;
}

export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
  owner_name: string;
  status: ProjectStatus;
  priority: ProjectPriority;
  start_date: string | null;
  end_date: string | null;
  task_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectListParams {
  search?: string;
  status?: ProjectStatus;
  priority?: ProjectPriority;
  owner_id?: string;
  sort_by?: 'name' | 'status' | 'priority' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ProjectListResponse {
  data: ProjectResponse[];
  pagination: PaginationResponse;
}

export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'review', 'done', 'blocked'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];

export interface TaskRequest {
  title: string;
  description?: string;
  project_id: string;
  assignee_id?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_date?: string | null;
  estimated_hours?: number | null;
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
  estimated_hours: number | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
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
  data: TaskResponse[];
  pagination: PaginationResponse;
}

export const DOCUMENT_TYPE_OPTIONS = ['requirement', 'design', 'specification', 'report', 'other'] as const;
export type DocumentType = typeof DOCUMENT_TYPE_OPTIONS[number];

export interface DocumentRequest {
  name: string;
  description?: string;
  project_id: string;
  type: DocumentType;
  content?: string;
  file_url?: string | null;
}

export interface DocumentResponse {
  id: string;
  name: string;
  description: string | null;
  project_id: string;
  project_name: string;
  type: DocumentType;
  content: string | null;
  file_url: string | null;
  file_size: number | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentListParams {
  search?: string;
  project_id?: string;
  type?: DocumentType;
  sort_by?: 'name' | 'type' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface DocumentListResponse {
  data: DocumentResponse[];
  pagination: PaginationResponse;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: UserResponse;
}