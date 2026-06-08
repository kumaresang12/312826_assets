export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export const TASK_TYPE_OPTIONS = ['review', 'approval', 'input_required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['pending', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const PROJECT_STATUS_OPTIONS = ['active', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const MARKETPLACE_CATEGORY_OPTIONS = ['ai_starter', 'template', 'integration', 'workflow'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'task_completed', 'mention', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export const ACTIVITY_TYPE_OPTIONS = ['task_completed', 'task_assigned', 'project_created', 'comment_added'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['task', 'project', 'client'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export interface WorklistTask {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id?: string;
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
export interface WorklistTaskListResponse {
  items: WorklistTask[];
  pagination: PaginationMeta;
}
export interface GroupedProject {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: WorklistTask[];
}
export interface GroupedClient {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: GroupedProject[];
}
export interface WorklistGroupedResponse {
  clients: GroupedClient[];
  total_tasks: number;
  total_clients: number;
  pagination: PaginationMeta;
}
export interface FilterOptionItem {
  id: string;
  name: string;
}
export interface FilterOptions {
  clients: FilterOptionItem[];
  projects: FilterOptionItem[];
  task_types: TaskType[];
}
export interface Client {
  id: string;
  name: string;
  description: string | null;
  project_count?: number;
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
  pagination: PaginationMeta;
}
export interface Project {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name: string;
  status: ProjectStatus;
  task_count?: number;
  created_at: string;
  updated_at: string;
}
export interface ProjectCreate {
  name: string;
  description?: string;
  client_id: string;
}
export interface ProjectUpdate {
  name?: string;
  description?: string;
  status?: ProjectStatus;
}
export interface ProjectListResponse {
  items: Project[];
  pagination: PaginationMeta;
}
export interface DashboardStats {
  total_tasks: number;
  pending_tasks: number;
  completed_today: number;
  overdue_tasks?: number;
  tasks_by_type: Array<{ task_type: TaskType; count: number }>;
  tasks_by_client: Array<{ client_name: string; count: number }>;
}
export interface ActivityItem {
  id: string;
  activity_type: ActivityType;
  description: string;
  entity_type?: EntityType;
  entity_id?: string;
  entity_name?: string;
  created_at: string;
}
export interface ActivityFeedResponse {
  items: ActivityItem[];
}
export interface MarketplaceItem {
  id: string;
  name: string;
  description: string | null;
  category: MarketplaceCategory;
  icon_url: string | null;
  is_favorited: boolean;
  popularity_score?: number;
  created_at: string;
  updated_at: string;
}
export interface MarketplaceItemListResponse {
  items: MarketplaceItem[];
  pagination: PaginationMeta;
}
export interface Favorite {
  id: string;
  item_id: string;
  item: MarketplaceItem;
  created_at: string;
}
export interface FavoriteCreate {
  item_id: string;
}
export interface FavoriteListResponse {
  items: Favorite[];
  pagination: PaginationMeta;
}
export interface Notification {
  id: string;
  title: string;
  message: string;
  notification_type: NotificationType;
  is_read: boolean;
  entity_type: EntityType | null;
  entity_id: string | null;
  created_at: string;
}
export interface NotificationListResponse {
  items: Notification[];
  pagination: PaginationMeta;
  unread_count: number;
}
export interface Chat {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  is_archived: boolean;
  message_count?: number;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ChatCreate {
  title: string;
  project_id?: string;
}
export interface ChatListResponse {
  items: Chat[];
  pagination: PaginationMeta;
}
export interface WorklistTaskListParams {
  search?: string;
  client?: string[];
  project?: string[];
  task_type?: string[];
  status?: string;
  view?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface WorklistGroupedParams {
  search?: string;
  client?: string[];
  project?: string[];
  task_type?: string[];
  status?: string;
  clients_page?: number;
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
  is_favorited?: boolean;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}