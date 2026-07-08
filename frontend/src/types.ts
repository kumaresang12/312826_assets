export const TASK_STATUS_OPTIONS = ['review', 'approval', 'input_required', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const USER_ROLE_OPTIONS = ['solution_architect', 'project_manager', 'consultant', 'developer', 'admin'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];

export interface PaginationInfo {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface WorklistTaskItem {
  task_id: string;
  task_name: string;
  status: TaskStatus;
  step_name: string;
  client_name?: string;
  project_name?: string;
}

export interface WorklistStepItem {
  step_id: string;
  step_name: string;
  tasks: WorklistTaskItem[];
}

export interface WorklistProjectItem {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  steps: WorklistStepItem[];
}

export interface WorklistClientItem {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: WorklistProjectItem[];
}

export interface WorklistSummary {
  total_tasks: number;
  total_clients: number;
}

export interface WorklistResponse {
  data: WorklistClientItem[];
  pagination: PaginationInfo;
  summary: WorklistSummary;
}

export interface FilterOption {
  id: string;
  name: string;
  count?: number;
}

export interface WorklistFilterOptions {
  clients: FilterOption[];
  projects: FilterOption[];
  steps: FilterOption[];
  statuses: FilterOption[];
}

export interface TaskResponse {
  id: string;
  name: string;
  description: string | null;
  status: TaskStatus;
  step_id: string;
  step_name?: string;
  project_id?: string;
  project_name?: string;
  client_id?: string;
  client_name?: string;
  assigned_user_id: string | null;
  assigned_user_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskStatusUpdateRequest {
  status: TaskStatus;
}

export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar_url: string | null;
  created_at: string;
}

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface WorklistListParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  step_id?: string;
  task_name?: string;
  status?: TaskStatus;
  view?: 'hierarchy' | 'flat';
  page?: number;
  page_size?: number;
}