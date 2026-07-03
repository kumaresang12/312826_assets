export interface Client {
  id: string;
  name: string;
  project_count: number;
  task_count: number;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  name: string;
  client_id: string;
  client_name: string;
  step_count: number;
  task_count: number;
  status: ProjectStatus;
  created_at: string;
  updated_at: string;
}

export const PROJECT_STATUS_OPTIONS = ['Active', 'On Hold', 'Completed', 'Archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export interface ProjectCreate {
  name: string;
  client_id: string;
  description?: string;
}

export interface ProjectUpdate {
  name?: string;
  description?: string;
  status?: ProjectStatus;
}

export interface ProjectDetail {
  id: string;
  name: string;
  description: string;
  client_id: string;
  client_name: string;
  status: ProjectStatus;
  step_count: number;
  task_count: number;
  steps: Step[];
  created_at: string;
  updated_at: string;
}

export interface ProjectListResponse {
  items: Project[];
  pagination: Pagination;
}

export interface Step {
  id: string;
  name: string;
  phase_name: string | null;
  project_id: string;
  task_count: number;
  tasks: Task[];
  created_at: string;
  updated_at: string;
}

export const TASK_STATUS_OPTIONS = ['Review', 'Completed', 'Input Required', 'Approval'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export interface Task {
  id: string;
  name: string;
  status: TaskStatus;
  step_id: string;
  step_name: string;
  assigned_user_id: string;
  created_at: string;
  updated_at: string;
}

export interface TaskDetail {
  id: string;
  name: string;
  status: TaskStatus;
  step_id: string;
  step_name: string;
  phase_name: string | null;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
  assigned_user_id: string;
  assigned_user_name: string;
  created_at: string;
  updated_at: string;
}

export interface TaskStatusUpdate {
  status: TaskStatus;
}

export interface WorklistResponse {
  items: WorklistClient[];
  flat_items?: TaskDetail[];
  pagination: Pagination;
  summary: WorklistSummary;
}

export interface WorklistClient {
  id: string;
  name: string;
  project_count: number;
  task_count: number;
  projects: WorklistProject[];
}

export interface WorklistProject {
  id: string;
  name: string;
  step_count: number;
  task_count: number;
  tasks: WorklistTask[];
}

export interface WorklistTask {
  id: string;
  name: string;
  status: TaskStatus;
  step_name: string;
  phase_name: string | null;
}

export interface WorklistSummary {
  total_tasks: number;
  total_clients: number;
  tasks_by_status: Record<string, number>;
}

export interface Pagination {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface WorklistListParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  status?: string[];
  view?: 'hierarchical' | 'flat';
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ClientsResponse {
  items: Client[];
}

export interface HealthResponse {
  status: string;
}

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}