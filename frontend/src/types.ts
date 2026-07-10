export const TASK_STATUS_OPTIONS = ['REVIEW', 'MARK_AS_COMPLETED', 'APPROVAL', 'COMPLETED', 'INPUT_REQUIRED'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface TaskSummary {
  id: string;
  name: string;
  status: TaskStatus;
}

export interface StepWorklist {
  id: string;
  name: string;
  tasks: TaskSummary[];
}

export interface ProjectWorklist {
  id: string;
  name: string;
  step_count: number;
  task_count: number;
  steps: StepWorklist[];
}

export interface ClientWorklist {
  id: string;
  name: string;
  project_count: number;
  task_count: number;
  projects: ProjectWorklist[];
}

export interface WorklistSummary {
  total_tasks: number;
  total_clients: number;
}

export interface WorklistResponse {
  clients: ClientWorklist[];
  summary: WorklistSummary;
  pagination: PaginationMeta;
}

export interface UserProfileResponse {
  id: string;
  name: string;
  role: string;
  email: string;
  avatar_url: string | null;
}

export interface ChatSummary {
  id: string;
  title: string;
  is_archived: boolean;
  last_message_at: string | null;
  created_at: string;
}

export interface ChatsListResponse {
  items: ChatSummary[];
  pagination: PaginationMeta;
}

export interface ChatCreateRequest {
  title?: string;
  project_id?: string | null;
}

export interface ChatResponse {
  id: string;
  title: string;
  is_archived: boolean;
  project_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface FilterOptionClient {
  id: string;
  name: string;
}

export interface FilterOptionProject {
  id: string;
  name: string;
  client_id: string;
}

export interface FilterOptionStep {
  id: string;
  name: string;
  project_id: string;
}

export interface FilterOptionsResponse {
  clients: FilterOptionClient[];
  projects: FilterOptionProject[];
  steps: FilterOptionStep[];
  task_types: string[];
  statuses: TaskStatus[];
}

export interface TaskStatusUpdateRequest {
  status: TaskStatus;
}

export interface TaskResponse {
  id: string;
  name: string;
  status: TaskStatus;
  step_id: string;
  assigned_user_id: string;
  created_at: string;
  updated_at: string;
}

export interface UserPreferencesResponse {
  default_page_size: number;
  default_worklist_view: 'hierarchical' | 'flat';
  collapsed_clients?: string[];
}

export interface UserPreferencesUpdateRequest {
  default_page_size?: number;
  default_worklist_view?: 'hierarchical' | 'flat';
  collapsed_clients?: string[];
}

export interface WorklistParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  step_id?: string;
  status?: TaskStatus;
  task_type?: string;
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_name' | 'status' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ChatsParams {
  archived?: boolean;
  page?: number;
  page_size?: number;
}

export interface TaskFlatRow {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string;
  step_name: string;
  task_name: string;
  status: TaskStatus;
  created_at?: string;
  updated_at?: string;
}

export interface WorklistFlatResponse {
  items: TaskFlatRow[];
  summary: WorklistSummary;
  pagination: PaginationMeta;
}

export interface WorklistFlatParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  step_id?: string;
  status?: TaskStatus;
  task_type?: string;
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_name' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}