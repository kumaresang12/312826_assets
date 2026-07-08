export interface HealthResponse {
  status: string;
}

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface UserResponse {
  id: string;
  full_name: string;
  role: string;
  email: string;
  profile_image?: string | null;
  created_at?: string;
  updated_at?: string;
}

export const TASK_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export interface TaskResponse {
  id: string;
  title: string;
  description?: string | null;
  status: TaskStatus;
  assigned_user_id: string;
  project_id: string;
  project_name?: string;
  client_id: string;
  client_name?: string;
  step_name: string;
  created_at?: string;
  updated_at?: string;
}

export interface TaskListResponse {
  items: TaskResponse[];
  pagination: PaginationMeta;
}

export interface TaskListParams {
  search?: string;
  status?: TaskStatus;
  project_id?: string;
  client_id?: string;
  sort_by?: 'created_at' | 'updated_at' | 'title' | 'status' | 'step_name';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'archived', 'on_hold'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export interface ProjectResponse {
  id: string;
  name: string;
  description?: string | null;
  client_id: string;
  client_name?: string;
  status: ProjectStatus;
  created_at?: string;
  updated_at?: string;
}

export interface ProjectCreateRequest {
  name: string;
  description?: string | null;
  client_id: string;
}

export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
}

export interface ProjectListParams {
  search?: string;
  status?: ProjectStatus;
  page?: number;
  page_size?: number;
}

export interface ChatResponse {
  id: string;
  title: string;
  is_archived: boolean;
  created_by_id: string;
  created_at?: string;
  last_activity_at?: string;
}

export interface ChatCreateRequest {
  title: string;
}

export interface ChatListResponse {
  items: ChatResponse[];
  pagination: PaginationMeta;
}

export interface ChatListParams {
  is_archived?: boolean;
  page?: number;
  page_size?: number;
}