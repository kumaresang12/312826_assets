export const TASK_STATUS_OPTIONS = ['Review', 'Completed', 'Input Required', 'Approval'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const VIEW_OPTIONS = ['hierarchical', 'flat'] as const;
export type ViewMode = typeof VIEW_OPTIONS[number];

export const SORT_BY_OPTIONS = ['client_name', 'project_name', 'step_name', 'task_name', 'status'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface Client {
  id: string;
  name: string;
  project_count: number;
  task_count: number;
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

export interface WorklistTask {
  id: string;
  name: string;
  status: TaskStatus;
  step_name: string;
  phase_name: string | null;
}

export interface WorklistProject {
  id: string;
  name: string;
  step_count: number;
  task_count: number;
  tasks: WorklistTask[];
}

export interface WorklistClient {
  id: string;
  name: string;
  project_count: number;
  task_count: number;
  projects: WorklistProject[];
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
  tasks_by_status: Record<string, number>;
}

export interface WorklistResponse {
  items: WorklistClient[];
  flat_items?: TaskDetail[];
  pagination: Pagination;
  summary: WorklistSummary;
}

export interface WorklistParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  status?: TaskStatus[];
  view?: ViewMode;
  sort_by?: SortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}

export interface ClientsResponse {
  items: Client[];
}