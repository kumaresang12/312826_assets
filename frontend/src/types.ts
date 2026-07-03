export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const STATUS_OPTIONS = ['Pending', 'Completed'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export interface WorklistTask {
  task_id: string;
  task_name: string;
  task_type: TaskType;
  status: Status;
  step_id: string;
  step_name: string;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
}
export interface WorklistTaskListResponse {
  items: WorklistTask[];
  pagination: PaginationMeta;
}
export interface FilterOption {
  id: string;
  name: string;
}
export interface WorklistFiltersResponse {
  clients: FilterOption[];
  projects: FilterOption[];
  task_types: TaskType[];
}
export interface TaskResponse {
  id: string;
  task_name: string;
  task_type: TaskType;
  status: Status;
  step_id: string;
  assigned_user_id: string | null;
  assigned_user_name: string | null;
  description: string | null;
  created_at: string;
  updated_at: string;
}
export interface HealthResponse {
  status: string;
}
export interface WorklistTaskListParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: string[];
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_name' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}