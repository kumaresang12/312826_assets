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
  task_name: string;
  step_name: string;
  phase_name: string;
  status: TaskStatus;
  can_complete?: boolean;
}

export interface WorklistProject {
  id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: WorklistTask[];
}

export interface WorklistClient {
  id: string;
  client_name: string;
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

export interface TaskResponse {
  id: string;
  task_name: string;
  status: TaskStatus;
  step_id: string;
  assigned_user_id?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface WorklistParams {
  search?: string;
  page?: number;
  page_size?: number;
}

export interface HealthResponse {
  status: string;
}