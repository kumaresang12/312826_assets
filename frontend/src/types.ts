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
export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const MARKETPLACE_CATEGORY_OPTIONS = ['ai_starter', 'template', 'solution'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export const ACTIVITY_TYPE_OPTIONS = ['task_completed', 'task_assigned', 'project_created', 'chat_started'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];
export const FAVORITE_ITEM_TYPE_OPTIONS = ['project', 'marketplace_item'] as const;
export type FavoriteItemType = typeof FAVORITE_ITEM_TYPE_OPTIONS[number];
export const CHAT_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatRole = typeof CHAT_ROLE_OPTIONS[number];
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
export interface TaskListResponse {
  items: TaskResponse[];
  pagination: PaginationMeta;
}
export interface TaskStatusUpdate {
  status: TaskStatus;
}
export interface GroupedProject {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: TaskResponse[];
}
export interface GroupedClient {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: GroupedProject[];
}
export interface GroupedTasksResponse {
  clients: GroupedClient[];
  total_tasks: number;
  total_clients: number;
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
export interface TaskFilterOptions {
  clients: FilterOptionClient[];
  projects: FilterOptionProject[];
  task_types: TaskType[];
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
  is_favorite: boolean;
  task_count: number;
  created_at: string;
  updated_at: string;
}
export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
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
export interface MarketplaceListResponse {
  items: MarketplaceItemResponse[];
  pagination: PaginationMeta;
}
export interface FavoriteItem {
  id: string;
  item_type: FavoriteItemType;
  item_id: string;
  name: string;
  description: string | null;
  created_at: string;
}
export interface FavoritesListResponse {
  items: FavoriteItem[];
  pagination: PaginationMeta;
}
export interface TasksByType {
  Review: number;
  Approval: number;
  'Input Required': number;
}
export interface DashboardStats {
  pending_tasks: number;
  completed_tasks_today: number;
  active_projects: number;
  total_clients: number;
  tasks_by_type: TasksByType;
}
export interface ActivityItem {
  id: string;
  activity_type: ActivityType;
  description: string;
  entity_type: string;
  entity_id: string;
  entity_name: string;
  created_at: string;
}
export interface RecentActivityResponse {
  items: ActivityItem[];
}
export interface ChatCreate {
  title?: string;
  project_id?: string | null;
}
export interface ChatResponse {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  is_archived: boolean;
  message_count: number;
  created_at: string;
  updated_at: string;
}
export interface ChatListResponse {
  items: ChatResponse[];
  pagination: PaginationMeta;
}
export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  created_at: string;
}
export interface ChatDetailResponse {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  is_archived: boolean;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
}
export interface ChatMessageCreate {
  content: string;
}
export interface ChatMessageResponse {
  user_message: ChatMessage;
  assistant_message: ChatMessage;
}
export interface TaskListParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: string[];
  status?: string;
  sort_by?: string;
  order?: string;
  view?: string;
  page?: number;
  page_size?: number;
}
export interface ProjectListParams {
  search?: string;
  client_id?: string;
  status?: string;
  is_favorite?: boolean;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface ClientListParams {
  search?: string;
  page?: number;
  page_size?: number;
}
export interface MarketplaceListParams {
  search?: string;
  category?: string;
  is_favorite?: boolean;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface FavoritesListParams {
  item_type?: string;
  page?: number;
  page_size?: number;
}
export interface ChatListParams {
  is_archived?: boolean;
  page?: number;
  page_size?: number;
}