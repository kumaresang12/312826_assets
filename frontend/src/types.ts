export interface UserResponse {
  id: string;
  name: string;
  role: string;
  avatar_url: string | null;
  email: string | null;
}
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface HealthResponse {
  status: string;
}
export const TASK_STATUS_OPTIONS = ['Review', 'Completed', 'Input Required', 'Approval'] as const;
export type TaskStatusEnum = typeof TASK_STATUS_OPTIONS[number];
export interface PaginationInfo {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface ClientResponse {
  id: string;
  name: string;
  project_count: number;
  task_count: number;
  created_at?: string;
  updated_at?: string;
}
export interface ProjectResponse {
  id: string;
  name: string;
  client_id: string;
  client_name: string;
  step_count: number;
  task_count: number;
  created_at?: string;
  updated_at?: string;
}
export interface TaskResponse {
  id: string;
  name: string;
  step_id: string;
  step_name: string;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
  status: TaskStatusEnum;
  assigned_user_id: string;
  can_complete?: boolean;
  created_at?: string;
  updated_at?: string;
}
export interface StepWithTasksResponse {
  id: string;
  name: string;
  phase_description: string | null;
  project_id: string;
  task_count: number;
  tasks: TaskResponse[];
}
export interface WorklistProjectItem {
  project: ProjectResponse;
  steps: StepWithTasksResponse[];
  is_expanded?: boolean;
}
export interface WorklistClientItem {
  client: ClientResponse;
  projects: WorklistProjectItem[];
  is_expanded?: boolean;
}
export interface WorklistSummary {
  total_tasks: number;
  total_clients: number;
  total_projects?: number;
  tasks_by_status?: {
    Review?: number;
    Completed?: number;
    'Input Required'?: number;
    Approval?: number;
  };
}
export interface WorklistResponse {
  items: WorklistClientItem[];
  flat_items?: TaskResponse[];
  pagination: PaginationInfo;
  summary: WorklistSummary;
}
export interface FilterOption {
  id: string;
  name: string;
}
export interface ProjectFilterOption {
  id: string;
  name: string;
  client_id: string;
}
export interface StepFilterOption {
  id: string;
  name: string;
  project_id: string;
}
export interface FilterOptionsResponse {
  clients: FilterOption[];
  projects: ProjectFilterOption[];
  steps: StepFilterOption[];
  statuses: TaskStatusEnum[];
}
export interface TaskExportItem {
  task_name: string;
  step_name: string;
  project_name: string;
  client_name: string;
  status: string;
}
export interface WorklistParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  step_id?: string;
  status?: TaskStatusEnum;
  view?: 'hierarchical' | 'flat';
  page?: number;
  page_size?: number;
}