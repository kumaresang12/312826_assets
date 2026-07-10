export const TASK_STATUS_OPTIONS = ['REVIEW', 'MARK_AS_COMPLETED', 'APPROVAL', 'COMPLETED', 'INPUT_REQUIRED'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const WORKLIST_VIEW_OPTIONS = ['hierarchical', 'flat'] as const;
export type WorklistView = typeof WORKLIST_VIEW_OPTIONS[number];

export const SORT_BY_OPTIONS = ['client_name', 'project_name', 'step_name', 'task_name', 'status', 'created_at', 'updated_at'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface TaskSummary {
  readonly id: string;
  name: string;
  status: TaskStatus;
}

export interface StepWorklist {
  readonly id: string;
  name: string;
  tasks: TaskSummary[];
}

export interface ProjectWorklist {
  readonly id: string;
  name: string;
  step_count: number;
  task_count: number;
  steps: StepWorklist[];
}

export interface ClientWorklist {
  readonly id: string;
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

export interface WorklistListParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  step_id?: string;
  status?: TaskStatus;
  task_type?: string;
  sort_by?: SortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}

export interface UserProfileResponse {
  readonly id: string;
  name: string;
  role: string;
  email: string;
  avatar_url: string | null;
}

export interface ChatSummary {
  readonly id: string;
  title: string;
  is_archived: boolean;
  last_message_at: string | null;
  readonly created_at: string;
}

export interface ChatsListResponse {
  items: ChatSummary[];
  pagination: PaginationMeta;
}

export interface ChatsListParams {
  archived?: boolean;
  page?: number;
  page_size?: number;
}

export interface ChatCreateRequest {
  title?: string;
  project_id?: string | null;
}

export interface ChatResponse {
  readonly id: string;
  title: string;
  is_archived: boolean;
  project_id: string | null;
  readonly created_at: string;
  readonly updated_at: string;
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
  task_types: string[];
  statuses: TaskStatus[];
}

export interface TaskStatusUpdateRequest {
  status: TaskStatus;
}

export interface TaskResponse {
  readonly id: string;
  name: string;
  status: TaskStatus;
  step_id: string;
  assigned_user_id: string;
  readonly created_at: string;
  readonly updated_at: string;
}

export interface UserPreferencesResponse {
  default_page_size: number;
  default_worklist_view: WorklistView;
  collapsed_clients?: string[];
}

export interface UserPreferencesUpdateRequest {
  default_page_size?: number;
  default_worklist_view?: WorklistView;
  collapsed_clients?: string[];
}

export interface HealthResponse {
  status: string;
}

export interface TaskFlatRow {
  readonly id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string;
  step_name: string;
  task_name: string;
  status: TaskStatus;
  readonly created_at?: string;
  readonly updated_at?: string;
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
  order?: Order;
  page?: number;
  page_size?: number;
}