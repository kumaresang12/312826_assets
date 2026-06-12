export const TASK_TYPE_OPTIONS = ['Review', 'Approve', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['Mark as completed', 'Completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const CLIENT_STATUS_OPTIONS = ['Active', 'Inactive'] as const;
export type ClientStatus = typeof CLIENT_STATUS_OPTIONS[number];
export const PROJECT_STATUS_OPTIONS = ['Active', 'On Hold', 'Completed', 'Cancelled'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const TASK_SORT_OPTIONS = ['project_name', 'client_name', 'step_name', 'task_type', 'assigned_at'] as const;
export type TaskSortBy = typeof TASK_SORT_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface TaskResponse {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string;
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
  assigned_at: string;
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
  sort_by?: TaskSortBy;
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
  industry: string;
  contact_email?: string;
  contact_phone?: string;
  status: ClientStatus;
  created_at: string;
  updated_at: string;
}
export interface ClientListResponse {
  items: ClientResponse[];
  total: number;
}
export interface ClientListParams {
  search?: string;
}
export interface ClientCreateRequest {
  name: string;
  industry: string;
  contact_email?: string;
  contact_phone?: string;
  status?: ClientStatus;
}
export interface ClientUpdateRequest {
  name?: string;
  industry?: string;
  contact_email?: string;
  contact_phone?: string;
  status?: ClientStatus;
}
export interface ProjectResponse {
  id: string;
  name: string;
  description?: string;
  client_id: string;
  client_name: string;
  status: ProjectStatus;
  start_date: string;
  end_date: string | null;
  created_at: string;
  updated_at: string;
}
export interface ProjectListResponse {
  items: ProjectResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ProjectListParams {
  search?: string;
  client_id?: string;
  status?: ProjectStatus;
  page?: number;
  page_size?: number;
}
export interface ProjectCreateRequest {
  name: string;
  description?: string;
  client_id: string;
  status?: ProjectStatus;
  start_date: string;
  end_date?: string | null;
}
export interface ProjectUpdateRequest {
  name?: string;
  description?: string;
  status?: ProjectStatus;
  start_date?: string;
  end_date?: string | null;
}
export interface TaskByType {
  task_type: TaskType;
  count: number;
}
export interface TaskByClient {
  client_name: string;
  count: number;
}
export interface DashboardStatsResponse {
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  tasks_by_type: TaskByType[];
  tasks_by_client: TaskByClient[];
}