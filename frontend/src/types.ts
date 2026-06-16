export const TASK_TYPE_OPTIONS = ['review', 'approval', 'input_required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['pending', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'on_hold', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const FAVORITE_ITEM_TYPE_OPTIONS = ['project', 'journey', 'step'] as const;
export type FavoriteItemType = typeof FAVORITE_ITEM_TYPE_OPTIONS[number];

export const MARKETPLACE_CATEGORY_OPTIONS = ['ai_starter', 'template', 'accelerator', 'integration'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];

export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface WorklistTaskResponse {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  journey_id: string | null;
  journey_name: string | null;
  step_id: string;
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
  assigned_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorklistTaskListResponse {
  items: WorklistTaskResponse[];
  pagination: PaginationMeta;
}

export interface WorklistGroupedTaskItem {
  id: string;
  step_id: string;
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
  assigned_at: string;
}

export interface WorklistGroupedProject {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: WorklistGroupedTaskItem[];
}

export interface WorklistGroupedClient {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: WorklistGroupedProject[];
}

export interface WorklistGroupedResponse {
  clients: WorklistGroupedClient[];
  total_tasks: number;
  total_clients: number;
}

export interface FilterOption {
  id: string;
  name: string;
}

export interface WorklistFiltersResponse {
  clients: FilterOption[];
  projects: FilterOption[];
  task_types: TaskType[];
}

export interface TaskStatusUpdateRequest {
  status: TaskStatus;
}

export interface ClientCreateRequest {
  name: string;
  description?: string | null;
  industry?: string | null;
  logo_url?: string | null;
}

export interface ClientUpdateRequest {
  name?: string;
  description?: string | null;
  industry?: string | null;
  logo_url?: string | null;
}

export interface ClientResponse {
  id: string;
  name: string;
  description: string | null;
  industry: string | null;
  logo_url: string | null;
  project_count?: number;
  created_at: string;
  updated_at: string;
}

export interface ClientListResponse {
  items: ClientResponse[];
  pagination: PaginationMeta;
}

export interface ProjectCreateRequest {
  name: string;
  client_id: string;
  description?: string | null;
  status?: ProjectStatus;
}

export interface ProjectUpdateRequest {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
}

export interface ProjectResponse {
  id: string;
  name: string;
  client_id: string;
  client_name: string;
  description: string | null;
  status: ProjectStatus;
  journey_count?: number;
  task_count?: number;
  created_at: string;
  updated_at: string;
}

export interface JourneySummary {
  id: string;
  name: string;
  step_count: number;
}

export interface ProjectDetailResponse {
  id: string;
  name: string;
  client_id: string;
  client_name: string;
  description: string | null;
  status: ProjectStatus;
  journeys: JourneySummary[];
  created_at: string;
  updated_at: string;
}

export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
}

export interface DashboardSummaryResponse {
  pending_tasks: number;
  completed_tasks_today: number;
  completed_tasks_week?: number;
  active_projects: number;
  clients_count: number;
  tasks_by_type?: {
    review?: number;
    approval?: number;
    input_required?: number;
  };
}

export interface RecentTasksResponse {
  items: WorklistTaskResponse[];
}

export interface FavoriteCreateRequest {
  item_type: FavoriteItemType;
  item_id: string;
}

export interface FavoriteResponse {
  id: string;
  item_type: FavoriteItemType;
  item_id: string;
  item_name: string;
  client_name: string | null;
  project_name: string | null;
  created_at: string;
}

export interface FavoriteListResponse {
  items: FavoriteResponse[];
  pagination: PaginationMeta;
}

export interface MarketplaceItemResponse {
  id: string;
  name: string;
  category: MarketplaceCategory;
  short_description: string;
  icon_url: string | null;
  popularity_score: number;
  created_at: string;
}

export interface MarketplaceItemDetailResponse {
  id: string;
  name: string;
  category: MarketplaceCategory;
  short_description: string;
  full_description: string;
  icon_url: string | null;
  documentation_url: string | null;
  popularity_score: number;
  features?: string[];
  created_at: string;
  updated_at: string;
}

export interface MarketplaceItemListResponse {
  items: MarketplaceItemResponse[];
  pagination: PaginationMeta;
}

export interface WorklistTaskListParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: string[];
  status?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
  view?: string;
}

export interface WorklistGroupedParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: string[];
  clients_per_page?: number;
}

export interface ClientListParams {
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ProjectListParams {
  search?: string;
  client_id?: string;
  status?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}

export interface FavoriteListParams {
  item_type?: string;
  page?: number;
  page_size?: number;
}

export interface MarketplaceListParams {
  search?: string;
  category?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}