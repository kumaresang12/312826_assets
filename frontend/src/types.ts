export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export const TASK_TYPE_OPTIONS = ['Review', 'Approve', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['Mark as completed', 'Completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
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
export interface TaskUpdateRequest {
  status: TaskStatus;
}
export interface TaskListParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: TaskType;
  status?: TaskStatus;
  sort_by?: 'project_name' | 'client_name' | 'step_name' | 'task_type' | 'assigned_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export const CLIENT_STATUS_OPTIONS = ['Active', 'Inactive'] as const;
export type ClientStatus = typeof CLIENT_STATUS_OPTIONS[number];
export interface ClientResponse {
  id: string;
  name: string;
  description: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  status: ClientStatus;
  created_at: string;
  updated_at: string;
}
export interface ClientListResponse {
  items: ClientResponse[];
  total: number;
}
export interface ClientCreateRequest {
  name: string;
  description?: string;
  contact_email?: string;
  contact_phone?: string;
  status?: ClientStatus;
}
export interface ClientUpdateRequest {
  name?: string;
  description?: string;
  contact_email?: string;
  contact_phone?: string;
  status?: ClientStatus;
}
export interface ClientListParams {
  search?: string;
}
export const PROJECT_STATUS_OPTIONS = ['Active', 'On Hold', 'Completed', 'Cancelled'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name: string;
  status: ProjectStatus;
  start_date: string | null;
  end_date: string | null;
  task_count: number;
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
export interface ProjectCreateRequest {
  name: string;
  description?: string;
  client_id: string;
  status?: ProjectStatus;
  start_date?: string;
  end_date?: string;
}
export interface ProjectUpdateRequest {
  name?: string;
  description?: string;
  status?: ProjectStatus;
  start_date?: string;
  end_date?: string;
}
export interface ProjectListParams {
  search?: string;
  client_id?: string;
  status?: ProjectStatus;
  sort_by?: 'name' | 'client_name' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TasksByType {
  review: number;
  approve: number;
  input_required: number;
}
export interface DashboardStatsResponse {
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  tasks_by_type: TasksByType;
  active_projects: number;
  active_clients: number;
}