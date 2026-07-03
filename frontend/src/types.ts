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

export interface UserResponse {
  id: string;
  full_name: string;
  email: string;
  role: string;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClientResponse {
  id: string;
  name: string;
  description: string | null;
  project_count: number;
  task_count: number;
  created_at: string;
  updated_at: string;
}

export const PROJECT_TYPE_OPTIONS = [
  'SAP S/4HANA Enhancement',
  'SAP S/4HANA Optimization',
  'SAP S/4HANA Maintenance',
  'SAP S/4HANA Security',
  'SAP S/4HANA Improvement',
  'SAP S/4HANA Future',
  'SAP S/4HANA Documentation',
  'Technology Reinvention'
] as const;
export type ProjectType = typeof PROJECT_TYPE_OPTIONS[number];

export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  project_type: ProjectType;
  client_id: string;
  client_name: string;
  step_count: number;
  task_count: number;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
}

export const TASK_STATUS_OPTIONS = ['Review', 'Completed', 'Input Required', 'Approval'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export interface TaskResponse {
  id: string;
  name: string;
  description: string | null;
  status: TaskStatus;
  step_id: string;
  step_name: string;
  step_display_name: string;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
  assigned_user_id: string | null;
  assigned_user_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorklistProjectGroup {
  project: ProjectResponse;
  tasks: TaskResponse[];
}

export interface WorklistClientGroup {
  client: ClientResponse;
  projects: WorklistProjectGroup[];
}

export interface WorklistSummaryResponse {
  total_tasks: number;
  total_clients: number;
  tasks_by_status: Record<string, number>;
}

export interface WorklistResponse {
  clients: WorklistClientGroup[];
  summary: WorklistSummaryResponse;
  pagination: PaginationMeta;
}

export interface FilterClientOption {
  id: string;
  name: string;
}

export interface FilterProjectOption {
  id: string;
  name: string;
  client_id: string;
}

export interface FilterOptionsResponse {
  clients: FilterClientOption[];
  projects: FilterProjectOption[];
  statuses: TaskStatus[];
}

export interface RecentProjectsResponse {
  items: ProjectResponse[];
}

export interface WorklistParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  status?: string[];
  clients_per_page?: number;
  page?: number;
}

export interface UpdateTaskStatusInput {
  status: TaskStatus;
}