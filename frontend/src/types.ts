export const STATUS_OPTIONS = ['review', 'completed', 'input_required', 'approval'] as const;
export type TaskStatus = typeof STATUS_OPTIONS[number];

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface UserResponse {
  id: string;
  user_name: string;
  role: string;
  email: string;
  avatar_url?: string | null;
  created_at?: string;
}

export interface TaskResponse {
  id: string;
  task_name: string;
  step_id: string;
  status: TaskStatus;
  assigned_user_id?: string;
}

export interface TaskDetailResponse {
  id: string;
  task_name: string;
  description?: string | null;
  step_id: string;
  step_name: string;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
  status: TaskStatus;
  assigned_user_id?: string;
  created_at?: string;
  updated_at?: string;
}

export interface TaskStatusUpdateRequest {
  status: TaskStatus;
}

export interface WorklistTaskResponse {
  id: string;
  task_name: string;
  status: TaskStatus;
}

export interface WorklistStepResponse {
  id: string;
  step_name: string;
  phase_name?: string | null;
  tasks: WorklistTaskResponse[];
}

export interface WorklistProjectResponse {
  id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  steps: WorklistStepResponse[];
}

export interface WorklistClientResponse {
  id: string;
  client_name: string;
  project_count: number;
  total_task_count: number;
  projects: WorklistProjectResponse[];
}

export interface PaginationResponse {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface WorklistResponse {
  clients: WorklistClientResponse[];
  pagination: PaginationResponse;
  total_tasks: number;
  total_clients: number;
}

export interface FilterOptionResponse {
  id: string;
  name: string;
}

export interface WorklistFilterOptionsResponse {
  clients: FilterOptionResponse[];
  projects: FilterOptionResponse[];
  steps: FilterOptionResponse[];
  statuses: TaskStatus[];
}

export interface WorklistListParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  step_id?: string[];
  status?: string[];
  page?: number;
  page_size?: number;
}