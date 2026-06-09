export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input_Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['pending', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const MARKETPLACE_CATEGORY_OPTIONS = ['solution', 'template', 'asset'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export const FAVORITE_ITEM_TYPE_OPTIONS = ['task', 'project', 'marketplace_item'] as const;
export type FavoriteItemType = typeof FAVORITE_ITEM_TYPE_OPTIONS[number];
export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'task_completed', 'project_update', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export interface TaskResponse {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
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
export interface TaskGroupedResponse {
  total_tasks: number;
  total_clients: number;
  clients: ClientTaskGroup[];
}
export interface TaskFilterOption {
  id: string;
  name: string;
  client_id?: string;
}
export interface TaskFilterOptions {
  clients: TaskFilterOption[];
  projects: TaskFilterOption[];
  task_types: TaskType[];
}
export interface ClientResponse {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
}
export interface ClientCreate {
  name: string;
}
export interface ClientUpdate {
  name?: string;
}
export interface ClientListResponse {
  items: ClientResponse[];
  pagination: PaginationMeta;
}
export interface ProjectResponse {
  id: string;
  name: string;
  client_id: string;
  client_name: string;
  description: string | null;
  status: ProjectStatus;
  created_at: string;
  updated_at: string;
}
export interface ProjectCreate {
  name: string;
  client_id: string;
  description?: string | null;
  status?: ProjectStatus;
}
export interface ProjectUpdate {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
}
export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
}
export interface DashboardStats {
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  tasks_by_client: { client_name: string; count: number }[];
  tasks_by_type: { task_type: TaskType; count: number }[];
}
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
export interface MarketplaceItemCreate {
  name: string;
  description?: string | null;
  category: MarketplaceCategory;
  tags?: string[];
}
export interface MarketplaceItemUpdate {
  name?: string;
  description?: string | null;
  category?: MarketplaceCategory;
  tags?: string[];
}
export interface MarketplaceListResponse {
  items: MarketplaceItemResponse[];
  pagination: PaginationMeta;
}
export interface FavoriteResponse {
  id: string;
  item_type: FavoriteItemType;
  item_id: string;
  item_name: string;
  created_at: string;
}
export interface FavoriteCreate {
  item_type: FavoriteItemType;
  item_id: string;
}
export interface FavoriteListResponse {
  items: FavoriteResponse[];
  pagination: PaginationMeta;
}
export interface NotificationResponse {
  id: string;
  title: string;
  message: string;
  notification_type: NotificationType;
  is_read: boolean;
  related_item_type: FavoriteItemType | null;
  related_item_id: string | null;
  created_at: string;
}
export interface NotificationListResponse {
  items: NotificationResponse[];
  pagination: PaginationMeta;
  unread_count: number;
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
  view?: string;
}
export interface TaskGroupedParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: string[];
  status?: string;
  clients_per_page?: number;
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
export interface MarketplaceListParams {
  search?: string;
  category?: string;
  tags?: string;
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
export interface NotificationListParams {
  unread_only?: boolean;
  page?: number;
  page_size?: number;
}