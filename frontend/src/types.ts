export const TASK_STATUS_OPTIONS = ['Review', 'Approval', 'Completed', 'Input Required'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const PROJECT_STATUS_OPTIONS = ['Active', 'Completed', 'On Hold', 'Archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const USER_ROLE_OPTIONS = ['AI Engineer', 'Data Scientist', 'Solution Architect', 'Project Manager', 'Team Lead'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];

export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface TaskResponse {
  id: string;
  task_name: string;
  status: TaskStatus;
  assigned_user_id: string;
  project_id: string;
  project_name?: string;
  step_id: string;
  step_name?: string;
  phase_name?: string | null;
  client_id: string;
  client_name?: string;
  due_date?: string | null;
  completed_at?: string | null;
  created_at: string;
  updated_at?: string;
}

export interface TaskListResponse {
  items: TaskResponse[];
  pagination: PaginationMeta;
}

export interface TaskListParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  step_id?: string;
  status?: TaskStatus;
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_name' | 'status' | 'created_at' | 'due_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface TaskStatusUpdateRequest {
  status: TaskStatus;
}

export interface ProjectResponse {
  id: string;
  project_name: string;
  client_id: string;
  client_name?: string;
  description?: string | null;
  phase?: string | null;
  status: ProjectStatus;
  created_at: string;
  updated_at?: string;
}

export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
}

export interface ProjectCreateRequest {
  project_name: string;
  client_id: string;
  description?: string;
  phase?: string;
}

export interface ChatResponse {
  id: string;
  user_id: string;
  title: string;
  project_id?: string | null;
  project_name?: string | null;
  is_archived: boolean;
  message_count?: number;
  last_activity_at?: string | null;
  created_at: string;
  updated_at?: string;
}

export interface ChatListResponse {
  items: ChatResponse[];
  pagination: PaginationMeta;
}

export interface ChatCreateRequest {
  title?: string;
  project_id?: string;
}

export interface UserResponse {
  id: string;
  user_name: string;
  role: UserRole;
  email: string;
  profile_image_url?: string | null;
  preferences?: Record<string, unknown> | null;
  created_at: string;
  updated_at?: string;
}

export interface UserPreferencesUpdateRequest {
  preferences?: Record<string, unknown>;
}

export interface ExportParams {
  search?: string;
  status?: TaskStatus;
  format?: 'csv' | 'json';
}