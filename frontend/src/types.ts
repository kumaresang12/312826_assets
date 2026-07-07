export const TASK_STATUS_OPTIONS = ['Review', 'Completed', 'Input Required', 'Approval'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface PaginationInfo {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface TaskWorklistItem {
  id: string;
  name: string;
  step_name: string;
  status: TaskStatus;
  can_complete: boolean;
}

export interface ProjectWorklistItem {
  id: string;
  name: string;
  step_count: number;
  task_count: number;
  tasks: TaskWorklistItem[];
}

export interface ClientWorklistItem {
  id: string;
  name: string;
  project_count: number;
  task_count: number;
  projects: ProjectWorklistItem[];
}

export interface WorklistResponse {
  clients: ClientWorklistItem[];
  total_tasks: number;
  total_clients: number;
  pagination: PaginationInfo;
}

export interface ClientResponse {
  id: string;
  name: string;
  project_count: number;
  task_count: number;
  created_at?: string;
  updated_at?: string;
}

export interface ClientsResponse {
  clients: ClientResponse[];
}

export interface ProjectResponse {
  id: string;
  name: string;
  client_id: string;
  step_count: number;
  task_count: number;
  created_at?: string;
  updated_at?: string;
}

export interface ProjectsResponse {
  projects: ProjectResponse[];
}

export interface UserResponse {
  id: string;
  name: string;
  role: string;
  email: string;
  avatar_url?: string | null;
  created_at?: string;
}

export interface TaskResponse {
  id: string;
  name: string;
  step_id: string;
  status: TaskStatus;
  assigned_user_id: string;
  created_at?: string;
  updated_at?: string;
}

export interface TaskFlatItem {
  id: string;
  task_name: string;
  step_name: string;
  project_name: string;
  client_name: string;
  client_id?: string;
  project_id?: string;
  step_id?: string;
  status: TaskStatus;
  can_complete: boolean;
}

export interface WorklistFlatResponse {
  tasks: TaskFlatItem[];
  total_tasks: number;
  total_clients: number;
  pagination: PaginationInfo;
}

export interface WorklistFlatParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  status?: string;
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_name' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface WorklistParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  status?: string;
  view?: 'hierarchical' | 'flat';
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_name' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}