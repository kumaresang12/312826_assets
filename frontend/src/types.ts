export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface WorklistResponse {
  items: WorklistClientGroup[];
  flat_items?: WorklistFlatTask[];
  pagination: PaginationInfo;
  summary: WorklistSummary;
}

export interface WorklistClientGroup {
  readonly client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: WorklistProjectGroup[];
}

export interface WorklistProjectGroup {
  readonly project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: WorklistTask[];
}

export interface WorklistTask {
  readonly task_id: string;
  task_name: string;
  readonly step_id?: string;
  step_name: string;
  status: TaskStatus;
  can_complete: boolean;
  due_date?: string | null;
}

export interface WorklistFlatTask {
  readonly task_id: string;
  task_name: string;
  readonly step_id?: string;
  step_name: string;
  readonly project_id?: string;
  project_name: string;
  readonly client_id?: string;
  client_name: string;
  status: TaskStatus;
  can_complete: boolean;
  due_date?: string | null;
}

export interface WorklistSummary {
  total_tasks: number;
  total_clients: number;
  tasks_by_status?: Record<string, number>;
}

export interface PaginationInfo {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface TaskResponse {
  readonly id: string;
  name: string;
  step_id: string;
  step_name?: string;
  project_id?: string;
  project_name?: string;
  client_id?: string;
  client_name?: string;
  assigned_user_id: string;
  assigned_user_name?: string;
  status: TaskStatus;
  can_complete?: boolean;
  due_date?: string | null;
  readonly created_at?: string;
  readonly updated_at?: string;
}

export interface FilterOptionsResponse {
  clients: FilterOption[];
  projects: FilterOption[];
  statuses: FilterOption[];
}

export interface FilterOption {
  value: string;
  label: string;
  count?: number;
}

export interface UserResponse {
  readonly id: string;
  name: string;
  email: string;
  role: string;
  avatar_url?: string | null;
  readonly created_at?: string;
  readonly updated_at?: string;
}

export const TASK_STATUS_OPTIONS = ['review', 'completed', 'input_required', 'approval'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export interface WorklistParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  status?: string[];
  page?: number;
  page_size?: number;
  view?: 'hierarchical' | 'flat';
}