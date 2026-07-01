export const TASK_TYPE_OPTIONS = ['Review', 'Approve', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['Pending', 'Completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const PROJECT_STATUS_OPTIONS = ['Active', 'On Hold', 'Completed', 'Archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const STEP_STATUS_OPTIONS = ['Not Started', 'In Progress', 'Completed', 'Blocked'] as const;
export type StepStatus = typeof STEP_STATUS_OPTIONS[number];
export interface TaskResponse {
  id: string;
  task_type: TaskType;
  status: TaskStatus;
  assigned_at: string;
  step_id: string;
  step_name: string;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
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
  sort_by?: 'project_name' | 'client_name' | 'step_name' | 'task_type' | 'assigned_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TaskStatusUpdateRequest {
  status: TaskStatus;
}
export interface ClientResponse {
  id: string;
  name: string;
  description: string | null;
  project_count: number;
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
}
export interface ClientUpdateRequest {
  name?: string;
  description?: string;
}
export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  client_id: string;
  client_name: string;
  step_count: number;
  task_count: number;
  created_at: string;
  updated_at: string;
}
export interface ProjectDetailResponse {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  client_id: string;
  client_name: string;
  steps: StepResponse[];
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
  sort_by?: 'name' | 'client_name' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ProjectCreateRequest {
  name: string;
  client_id: string;
  description?: string;
  status?: ProjectStatus;
}
export interface ProjectUpdateRequest {
  name?: string;
  description?: string;
  status?: ProjectStatus;
}
export interface StepResponse {
  id: string;
  name: string;
  description: string | null;
  status: StepStatus;
  order_index: number;
  project_id: string;
  task_count: number;
  created_at: string;
  updated_at: string;
}
export interface StepListResponse {
  items: StepResponse[];
  total: number;
}
export interface StepCreateRequest {
  name: string;
  description?: string;
  status?: StepStatus;
  order_index?: number;
}
export interface StepUpdateRequest {
  name?: string;
  description?: string;
  status?: StepStatus;
  order_index?: number;
}
export interface FilterOptionsResponse {
  clients: { id: string; name: string }[];
  projects: { id: string; name: string }[];
  task_types: TaskType[];
}