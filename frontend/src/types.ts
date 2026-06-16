export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['pending', 'completed'] as const;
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
  assigned_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskListResponse {
  items: TaskResponse[];
  pagination: PaginationMeta;
}

export interface TaskStatusUpdateRequest {
  status: TaskStatus;
}

export interface ProjectGroupedTasks {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: TaskResponse[];
}

export interface ClientGroupedTasks {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: ProjectGroupedTasks[];
}

export interface GroupedTaskListResponse {
  clients: ClientGroupedTasks[];
  total_tasks: number;
  total_clients: number;
  pagination: PaginationMeta;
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

export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name: string;
  status: ProjectStatus;
  created_at: string;
  updated_at: string;
}

export interface ProjectListResponse {
  items: ProjectResponse[];
}

export interface TasksByType {
  task_type: string;
  count: number;
}

export interface TasksByClient {
  client_name: string;
  count: number;
}

export interface DashboardSummaryResponse {
  total_pending_tasks: number;
  total_completed_tasks: number;
  tasks_by_type: TasksByType[];
  tasks_by_client: TasksByClient[];
  recent_activity: TaskResponse[];
}

export const FAVORITE_ITEM_TYPE_OPTIONS = ['project', 'journey', 'step'] as const;
export type FavoriteItemType = typeof FAVORITE_ITEM_TYPE_OPTIONS[number];

export interface FavoriteResponse {
  id: string;
  item_type: FavoriteItemType;
  item_id: string;
  item_name: string;
  item_description: string | null;
  created_at: string;
}

export interface FavoriteListResponse {
  items: FavoriteResponse[];
  pagination: PaginationMeta;
}

export interface FavoriteCreateRequest {
  item_type: FavoriteItemType;
  item_id: string;
}

export const MARKETPLACE_CATEGORY_OPTIONS = ['template', 'accelerator', 'journey', 'integration'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];

export interface MarketplaceItemResponse {
  id: string;
  name: string;
  category: MarketplaceCategory;
  description: string;
  short_description: string | null;
  icon_url: string | null;
  popularity: number;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface MarketplaceItemListResponse {
  items: MarketplaceItemResponse[];
  pagination: PaginationMeta;
}

export interface TaskListParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: TaskType;
  status?: TaskStatus;
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
  view?: 'flat' | 'grouped';
}

export interface GroupedTaskListParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: TaskType;
  clients_per_page?: number;
  page?: number;
}

export interface ClientListParams {
  search?: string;
}

export interface ProjectListParams {
  search?: string;
  client_id?: string;
}

export interface FavoriteListParams {
  item_type?: FavoriteItemType;
  page?: number;
  page_size?: number;
}

export interface MarketplaceItemListParams {
  search?: string;
  category?: MarketplaceCategory;
  sort_by?: 'name' | 'created_at' | 'popularity';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ExportTasksParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: TaskType;
  status?: TaskStatus;
  format?: 'csv' | 'json';
}