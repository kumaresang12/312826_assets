export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}
export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export const USER_ROLE_OPTIONS = ['Solution Architect', 'Project Manager', 'Consultant', 'Team Member'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];
export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  created_at?: string;
  updated_at?: string;
}
export const TASK_STATUS_OPTIONS = ['Review', 'Approval', 'Input Required', 'Completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export interface TaskResponse {
  id: string;
  task_name: string;
  step_id: string;
  assigned_user_id: string;
  status: TaskStatus;
  due_date?: string | null;
  created_at?: string;
  updated_at?: string;
}
export interface WorklistItem {
  task_id: string;
  task_name: string;
  task_status: TaskStatus;
  step_id: string;
  step_name: string;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
  due_date?: string | null;
  can_complete: boolean;
}
export interface WorklistFlatResponse {
  data: WorklistItem[];
  pagination: PaginationMeta;
}
export interface FilterOption {
  id: string;
  name: string;
}
export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export interface WorklistFilterOptions {
  clients: FilterOption[];
  projects: FilterOption[];
  task_types: TaskType[];
}
export interface WorklistListParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: string[];
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_name' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface HealthResponse {
  status: string;
}
export interface WorklistGroupedTask {
  task_id: string;
  task_name: string;
  task_status: TaskStatus;
  due_date?: string | null;
  can_complete: boolean;
}
export interface WorklistGroupedStep {
  step_id: string;
  step_name: string;
  tasks: WorklistGroupedTask[];
}
export interface WorklistGroupedProject {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  steps: WorklistGroupedStep[];
}
export interface WorklistGroupedClient {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: WorklistGroupedProject[];
}
export interface WorklistGroupedResponse {
  data: WorklistGroupedClient[];
  total_tasks: number;
  total_clients: number;
  pagination: PaginationMeta;
}
export interface WorklistGroupedParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: string[];
  page?: number;
  page_size?: number;
}