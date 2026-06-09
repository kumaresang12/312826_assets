export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['pending', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const MARKETPLACE_CATEGORY_OPTIONS = ['AI Agent', 'Template', 'Solution', 'Tool'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export const ACTIVITY_TYPE_OPTIONS = ['task_completed', 'task_assigned', 'project_created', 'chat_created'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['task', 'project', 'chat'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export const FAVORITE_ITEM_TYPE_OPTIONS = ['project', 'marketplace_item'] as const;
export type FavoriteItemType = typeof FAVORITE_ITEM_TYPE_OPTIONS[number];
export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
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
  created_at: string;
  updated_at: string;
}
export interface TaskListResponse {
  items: TaskResponse[];
  pagination: PaginationMeta;
}
export interface TaskStatusUpdate {
  status: TaskStatus;
}
export interface GroupedTaskItem {
  task_id: string;
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
}
export interface GroupedProject {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: GroupedTaskItem[];
}
export interface GroupedClient {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: GroupedProject[];
}
export interface GroupedTaskListResponse {
  clients: GroupedClient[];
  total_tasks: number;
  total_clients: number;
  pagination: PaginationMeta;
}
export interface FilterOption {
  id: string;
  name: string;
}
export interface FilterOptionsResponse {
  clients: FilterOption[];
  projects: FilterOption[];
  task_types: TaskType[];
}
export interface ClientResponse {
  id: string;
  name: string;
  project_count?: number;
  task_count?: number;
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
  is_favorite: boolean;
  task_count?: number;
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
}
export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
}
export interface FavoriteToggle {
  is_favorite: boolean;
}
export interface DashboardSummaryResponse {
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  tasks_by_type: Array<{ task_type: TaskType; count: number }>;
  tasks_by_client: Array<{ client_name: string; count: number }>;
}
export interface ActivityItem {
  id: string;
  activity_type: ActivityType;
  description: string;
  entity_type: EntityType | null;
  entity_id: string | null;
  timestamp: string;
}
export interface RecentActivityResponse {
  items: ActivityItem[];
}
export interface MarketplaceItemResponse {
  id: string;
  name: string;
  description: string | null;
  category: MarketplaceCategory;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
}
export interface MarketplaceItemListResponse {
  items: MarketplaceItemResponse[];
  pagination: PaginationMeta;
}
export interface FavoriteItem {
  id: string;
  item_type: FavoriteItemType;
  item_id: string;
  item_name: string;
  created_at: string;
}
export interface FavoriteListResponse {
  items: FavoriteItem[];
  pagination: PaginationMeta;
}
export interface ChatResponse {
  id: string;
  title: string;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}
export interface ChatCreate {
  title?: string;
}
export interface ChatUpdate {
  title?: string;
}
export interface ChatListResponse {
  items: ChatResponse[];
  pagination: PaginationMeta;
}
export interface ArchiveToggle {
  is_archived: boolean;
}
export interface NotificationResponse {
  id: string;
  title: string;
  message: string | null;
  is_read: boolean;
  created_at: string;
}
export interface NotificationListResponse {
  items: NotificationResponse[];
  pagination: PaginationMeta;
}
export interface WorklistTasksParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: TaskType[];
  status?: TaskStatus;
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
  order?: 'asc' | 'desc';
  view?: 'flat' | 'grouped';
  page?: number;
  page_size?: number;
}
export interface WorklistGroupedParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: TaskType[];
  clients_page?: number;
  clients_per_page?: number;
}