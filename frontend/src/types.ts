export const TASK_STATUS_OPTIONS = ['Review', 'Approval', 'Completed', 'Input Required'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface Pagination {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface WorklistSummary {
  total_tasks: number;
  total_clients: number;
  tasks_by_status?: Record<string, number>;
}

export interface TaskRow {
  task_id: string;
  task_name: string;
  status: TaskStatus;
  step_name: string;
  phase_name: string;
  step_display: string;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectWorklist {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: TaskRow[];
}

export interface ClientWorklist {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: ProjectWorklist[];
}

export interface WorklistResponse {
  items?: ClientWorklist[];
  flat_items?: TaskRow[];
  pagination?: Pagination;
  summary?: WorklistSummary;
}

export interface FilterOptionClient {
  id: string;
  name: string;
}

export interface FilterOptionProject {
  id: string;
  name: string;
  client_id: string;
}

export interface FilterOptions {
  clients: FilterOptionClient[];
  projects: FilterOptionProject[];
  statuses: TaskStatus[];
}

export interface TaskResponse {
  id: string;
  task_name: string;
  status: TaskStatus;
  step_id: string;
  step_name: string;
  phase_name: string;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
  assigned_user_id: string;
  created_at: string;
  updated_at: string;
}

export interface TaskStatusUpdate {
  status: TaskStatus;
}

export interface UserProfile {
  id: string;
  user_name: string;
  email: string;
  role: string;
  avatar_url?: string | null;
}

export interface WorklistParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  status?: string[];
  view?: 'hierarchical' | 'flat';
  page?: number;
  page_size?: number;
}