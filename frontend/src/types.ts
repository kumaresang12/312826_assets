export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['pending', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const PROJECT_STATUS_OPTIONS = ['active', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const FAVORITE_ITEM_TYPE_OPTIONS = ['project', 'marketplace_item'] as const;
export type FavoriteItemType = typeof FAVORITE_ITEM_TYPE_OPTIONS[number];
export const ACTIVITY_TYPE_OPTIONS = ['task_completed', 'task_assigned', 'project_created', 'project_archived'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['task', 'project'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export const ARCHIVED_ITEM_TYPE_OPTIONS = ['project', 'task'] as const;
export type ArchivedItemType = typeof ARCHIVED_ITEM_TYPE_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}
export interface Task {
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
  items: Task[];
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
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
}
export interface GroupedTasksResponse {
  clients: ClientGroup[];
  total_tasks: number;
  total_clients: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ClientGroup {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: ProjectGroup[];
}
export interface ProjectGroup {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: Task[];
}
export interface Client {
  id: string;
  name: string;
  description: string | null;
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
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface ClientListParams {
  search?: string;
  page?: number;
  page_size?: number;
}
export interface Project {
  id: string;
  name: string;
  client_id: string;
  client_name: string;
  description: string | null;
  status: ProjectStatus;
  is_favorite: boolean;
  task_count: number;
  created_at: string;
  updated_at: string;
}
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
export interface ProjectListResponse {
  items: Project[];
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface ProjectListParams {
  search?: string;
  client_id?: string;
  status?: ProjectStatus;
  is_favorite?: boolean;
  sort_by?: 'name' | 'client_name' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface FavoriteToggle {
  is_favorite: boolean;
}
export interface ArchiveToggle {
  archived: boolean;
}
export interface MarketplaceItem {
  id: string;
  name: string;
  description: string | null;
  category: string;
  tags: string[];
  icon_url: string | null;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
}
export interface MarketplaceItemCreate {
  name: string;
  category: string;
  description?: string;
  tags?: string[];
  icon_url?: string;
}
export interface MarketplaceItemUpdate {
  name?: string;
  category?: string;
  description?: string;
  tags?: string[];
  icon_url?: string;
}
export interface MarketplaceListResponse {
  items: MarketplaceItem[];
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface MarketplaceListParams {
  search?: string;
  category?: string;
  is_favorite?: boolean;
  sort_by?: 'name' | 'category' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface FavoriteItem {
  id: string;
  item_type: FavoriteItemType;
  item_id: string;
  item_name: string;
  item_description: string | null;
  favorited_at: string;
}
export interface FavoritesListResponse {
  items: FavoriteItem[];
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface FavoritesListParams {
  item_type?: FavoriteItemType;
  page?: number;
  page_size?: number;
}
export interface DashboardStats {
  pending_tasks: number;
  completed_tasks_today: number;
  total_tasks: number;
  active_projects: number;
  tasks_by_type: {
    Review: number;
    Approval: number;
    'Input Required': number;
  };
  tasks_by_client: Array<{ client_name: string; task_count: number }>;
}
export interface ActivityItem {
  id: string;
  activity_type: ActivityType;
  description: string;
  entity_type: EntityType;
  entity_id: string;
  entity_name: string;
  timestamp: string;
}
export interface RecentActivityResponse {
  items: ActivityItem[];
}
export interface ArchivedItem {
  id: string;
  item_type: ArchivedItemType;
  name: string;
  description: string | null;
  client_name: string | null;
  archived_at: string;
}
export interface ArchivesListResponse {
  items: ArchivedItem[];
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface ArchivesListParams {
  item_type?: ArchivedItemType;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface CategoriesResponse {
  categories: string[];
}