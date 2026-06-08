export interface Pagination {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export interface Task {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string;
  step_name: string;
  task_type: TaskType;
  is_completed: boolean;
  assigned_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface TaskListResponse {
  items: Task[];
  pagination: Pagination;
}
export interface TaskCompleteRequest {
  is_completed: boolean;
}
export interface TaskFilterOptions {
  clients: { id: string; name: string }[];
  projects: { id: string; name: string; client_id: string }[];
  task_types: TaskType[];
}
export interface TaskListParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: string[];
  is_completed?: boolean;
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
  group_by?: 'none' | 'client';
}
export interface Client {
  id: string;
  name: string;
  description: string | null;
  project_count: number;
  task_count: number;
  created_at: string;
  updated_at: string;
}
export interface ClientCreate {
  name: string;
  description?: string;
}
export interface ClientUpdate {
  name?: string;
  description?: string;
}
export interface ClientListResponse {
  items: Client[];
  pagination: Pagination;
}
export interface ClientListParams {
  search?: string;
  page?: number;
  page_size?: number;
}
export const PROJECT_STATUS_OPTIONS = ['Active', 'Completed', 'On Hold', 'Archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export interface Project {
  id: string;
  client_id: string;
  client_name: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  task_count: number;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
}
export interface ProjectCreate {
  client_id: string;
  name: string;
  description?: string;
  status?: ProjectStatus;
}
export interface ProjectUpdate {
  name?: string;
  description?: string;
  status?: ProjectStatus;
}
export interface ProjectListResponse {
  items: Project[];
  pagination: Pagination;
}
export interface ProjectListParams {
  search?: string;
  client_id?: string;
  status?: ProjectStatus;
  sort_by?: 'name' | 'client_name' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export const MARKETPLACE_CATEGORY_OPTIONS = ['AI Tools', 'Templates', 'Integrations', 'Analytics', 'Automation'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export interface MarketplaceItem {
  id: string;
  name: string;
  description: string | null;
  category: MarketplaceCategory;
  icon_url: string | null;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
}
export interface MarketplaceItemListResponse {
  items: MarketplaceItem[];
  pagination: Pagination;
}
export interface MarketplaceListParams {
  search?: string;
  category?: MarketplaceCategory;
  is_favorite?: boolean;
  sort_by?: 'name' | 'category' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface FavoriteToggleRequest {
  is_favorite: boolean;
}
export const FAVORITE_ITEM_TYPE_OPTIONS = ['marketplace', 'project'] as const;
export type FavoriteItemType = typeof FAVORITE_ITEM_TYPE_OPTIONS[number];
export interface Favorite {
  id: string;
  item_id: string;
  item_type: FavoriteItemType;
  item_name: string;
  item_description: string | null;
  created_at: string;
}
export interface FavoriteListResponse {
  items: Favorite[];
  pagination: Pagination;
}
export interface FavoriteListParams {
  item_type?: FavoriteItemType;
  page?: number;
  page_size?: number;
}
export interface DashboardStats {
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  tasks_by_type: { task_type: TaskType; count: number }[];
  tasks_by_client: { client_id: string; client_name: string; count: number }[];
  recent_completions?: number;
  active_projects?: number;
}
export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'task_completed', 'project_update', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export const RELATED_ENTITY_TYPE_OPTIONS = ['task', 'project', 'client'] as const;
export type RelatedEntityType = typeof RELATED_ENTITY_TYPE_OPTIONS[number];
export interface Notification {
  id: string;
  title: string;
  message: string;
  notification_type: NotificationType;
  is_read: boolean;
  related_entity_id: string | null;
  related_entity_type: RelatedEntityType | null;
  created_at: string;
}
export interface NotificationListResponse {
  items: Notification[];
  pagination: Pagination;
  unread_count: number;
}
export interface NotificationListParams {
  is_read?: boolean;
  page?: number;
  page_size?: number;
}
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}