export const TASK_STATUS_OPTIONS = ['Review', 'Completed', 'Input Required', 'Approval'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export interface PaginationInfo {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface WorklistTask {
  id: string;
  name: string;
  step_name: string;
  status: TaskStatus;
  can_mark_completed: boolean;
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

export interface WorklistResponse {
  clients: WorklistClient[];
  total_tasks: number;
  total_clients: number;
  pagination: PaginationInfo;
}

export interface FilterOption {
  id: string;
  name: string;
}

export interface FilterOptionsResponse {
  clients: FilterOption[];
  projects: FilterOption[];
  steps: FilterOption[];
  statuses: TaskStatus[];
}

export interface TaskStatusUpdateRequest {
  status: TaskStatus;
}

export interface TaskDetailResponse {
  id: string;
  name: string;
  status: TaskStatus;
  step_id: string;
  step_name: string;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
  assigned_user_id: string;
  can_mark_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface WorklistParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  step_id?: string;
  status?: string;
  page?: number;
  page_size?: number;
}

export interface HealthResponse {
  status: string;
}