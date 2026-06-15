export const TASK_TYPE_OPTIONS = ['Review', 'Approve', 'Provide Input'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['Mark as completed', 'Completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const SORT_BY_OPTIONS = ['project_name', 'client_name', 'step_name', 'task_type', 'assigned_at'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export interface TaskResponse {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string;
  step_name: string;
  journey_id: string | null;
  journey_name: string | null;
  task_type: TaskType;
  status: TaskStatus;
  assigned_to_user_id: string;
  assigned_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface TaskListResponse {
  items: TaskResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TaskListParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: TaskType;
  status?: TaskStatus;
  sort_by?: SortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface TaskStatusUpdateRequest {
  status: TaskStatus;
}
export interface ClientResponse {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
}
export interface ClientListResponse {
  items: ClientResponse[];
}
export interface ClientListParams {
  search?: string;
}
export interface ProjectResponse {
  id: string;
  name: string;
  client_id: string;
  created_at: string;
  updated_at: string;
}
export interface ProjectListResponse {
  items: ProjectResponse[];
}
export interface ProjectListParams {
  search?: string;
  client_id?: string;
}
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}