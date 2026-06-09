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
  task_type: TaskType;
  status: TaskStatus;
  assigned_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface TaskStatusUpdate {
  status: TaskStatus;
}
export interface TaskListResponse {
  items: TaskResponse[];
  pagination: PaginationMeta;
}
export interface TaskListParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: string[];
  status?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
  group_by?: string;
}
export interface ClientTaskGroup {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: ProjectTaskGroup[];
}
export interface ProjectTaskGroup {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: TaskResponse[];
}
export interface GroupedTasksResponse {
  clients: ClientTaskGroup[];
  total_tasks: number;
  total_clients: number;
}
export interface GroupedTasksParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: string[];
}
export interface ClientCreate {
  name: string;
}
export interface ClientUpdate {
  name?: string;
}
export interface ClientResponse {
  id: string;
  name: string;
  project_count: number;
  created_at: string;
  updated_at: string;
}
export interface ClientListResponse {
  items: ClientResponse[];
  pagination: PaginationMeta;
}
export interface ClientListParams {
  search?: string;
  page?: number;
  page_size?: number;
}
export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export interface ProjectCreate {
  name: string;
  client_id: string;
  description?: string;
}
export interface ProjectUpdate {
  name?: string;
  description?: string;
  status?: ProjectStatus;
}
export interface ProjectResponse {
  id: string;
  name: string;
  client_id: string;
  client_name: string;
  description: string | null;
  status: ProjectStatus;
  task_count: number;
  is_favorited: boolean;
  created_at: string;
  updated_at: string;
}
export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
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
export const MARKETPLACE_CATEGORY_OPTIONS = ['template', 'accelerator', 'tool', 'integration'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export interface MarketplaceItemResponse {
  id: string;
  name: string;
  description: string | null;
  category: MarketplaceCategory;
  tags: string[];
  popularity: number;
  is_favorited: boolean;
  created_at: string;
  updated_at: string;
}
export interface MarketplaceListResponse {
  items: MarketplaceItemResponse[];
  pagination: PaginationMeta;
}
export interface MarketplaceListParams {
  search?: string;
  category?: string;
  tag?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export const FAVORITE_ITEM_TYPE_OPTIONS = ['project', 'marketplace_item'] as const;
export type FavoriteItemType = typeof FAVORITE_ITEM_TYPE_OPTIONS[number];
export interface FavoriteCreate {
  item_type: FavoriteItemType;
  item_id: string;
}
export interface FavoriteResponse {
  id: string;
  item_type: FavoriteItemType;
  item_id: string;
  item_name: string;
  created_at: string;
}
export interface FavoriteListResponse {
  items: FavoriteResponse[];
  pagination: PaginationMeta;
}
export interface FavoriteListParams {
  item_type?: string;
  page?: number;
  page_size?: number;
}
export interface TasksByType {
  Review: number;
  Approval: number;
  'Input Required': number;
}
export interface DashboardStatsResponse {
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  tasks_by_type: TasksByType;
  active_projects: number;
  total_clients: number;
}
export const ACTIVITY_TYPE_OPTIONS = ['task_completed', 'task_assigned', 'project_created', 'project_archived'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['task', 'project', 'client'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export interface ActivityResponse {
  id: string;
  activity_type: ActivityType;
  description: string;
  entity_type: EntityType;
  entity_id: string;
  entity_name: string;
  created_at: string;
}
export interface ActivityListResponse {
  items: ActivityResponse[];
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
export interface FilterOptionsResponse {
  clients: FilterOptionClient[];
  projects: FilterOptionProject[];
  task_types: TaskType[];
}
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}