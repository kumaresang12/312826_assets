export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export const TASK_STATUS_OPTIONS = ['REVIEW', 'COMPLETED', 'INPUT_REQUIRED', 'APPROVAL'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const TASK_ACTION_OPTIONS = ['MARK_COMPLETE'] as const;
export type TaskAction = typeof TASK_ACTION_OPTIONS[number];

export interface WorklistTask {
  id: string;
  step_name: string;
  task_name: string;
  status: TaskStatus;
  actions: TaskAction[];
}

export interface WorklistProject {
  id: string;
  name: string;
  step_count: number;
  task_count: number;
  tasks: WorklistTask[];
}

export interface WorklistClient {
  id: string;
  name: string;
  project_count: number;
  task_count: number;
  projects: WorklistProject[];
}

export interface WorklistFlatTask {
  id: string;
  client_name: string;
  client_id: string;
  project_name: string;
  project_id: string;
  step_name: string;
  task_name: string;
  status: TaskStatus;
  actions: TaskAction[];
}

export interface WorklistData {
  total_tasks: number;
  total_clients: number;
  clients: WorklistClient[];
  flat_tasks: WorklistFlatTask[];
}

export interface WorklistResponse {
  data: WorklistData;
  pagination: PaginationMeta;
}

export interface WorklistParams {
  page?: number;
  page_size?: number;
  search?: string;
  client_id?: string[];
  project_id?: string[];
  status?: TaskStatus[];
  view?: 'hierarchical' | 'flat';
}

export interface ClientResponse {
  id: string;
  name: string;
  description: string | null;
  industry: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClientListResponse {
  data: ClientResponse[];
  pagination: PaginationMeta;
}

export interface ClientCreateRequest {
  name: string;
  description?: string | null;
  industry?: string | null;
}

export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url: string | null;
}

export interface ChatResponse {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  message_count: number;
  is_archived: boolean;
  last_message_at: string | null;
  created_at: string;
}

export interface ChatListResponse {
  data: ChatResponse[];
  pagination: PaginationMeta;
}

export interface ChatCreateRequest {
  title: string;
  project_id?: string | null;
}

export interface TaskStatusUpdateRequest {
  status: TaskStatus;
}

export interface TaskResponse {
  id: string;
  status: TaskStatus;
  updated_at: string;
  updated_by: string;
}

export interface HealthResponse {
  status: string;
}