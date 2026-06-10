export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['Mark as Completed', 'Completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export interface Task {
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
  items: Task[];
  pagination: PaginationMeta;
}
export interface TaskListParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: string[];
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
  view?: 'flat' | 'grouped';
}
export interface GroupedTaskItem {
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
  task_id: string;
}
export interface ProjectGroup {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: GroupedTaskItem[];
}
export interface ClientGroup {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: ProjectGroup[];
}
export interface GroupedTaskListResponse {
  items: ClientGroup[];
  total_tasks: number;
  total_clients: number;
  pagination: PaginationMeta;
}
export interface FilterOption {
  id: string;
  name: string;
}
export interface TaskFilterOptions {
  clients: FilterOption[];
  projects: FilterOption[];
  task_types: TaskType[];
}
export const PROJECT_STATUS_OPTIONS = ['Active', 'Completed', 'On Hold', 'Archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export interface Client {
  id: string;
  name: string;
  description: string | null;
  industry: string | null;
  project_count: number;
  created_at: string;
  updated_at: string;
}
export interface ClientCreate {
  name: string;
  description?: string;
  industry?: string;
}
export interface ClientUpdate {
  name?: string;
  description?: string;
  industry?: string;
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
  task_count: number;
  created_at: string;
  updated_at: string;
}
export interface ProjectCreate {
  name: string;
  description?: string;
  client_id: string;
  status?: ProjectStatus;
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
export const MARKETPLACE_CATEGORY_OPTIONS = ['AI Starter', 'Template', 'Tool', 'Integration'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export interface MarketplaceItem {
  id: string;
  name: string;
  description: string;
  category: MarketplaceCategory;
  icon_url: string | null;
  popularity_score: number;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
}
export interface MarketplaceItemListResponse {
  items: MarketplaceItem[];
  pagination: PaginationMeta;
}
export const FAVORITE_ITEM_TYPE_OPTIONS = ['project', 'marketplace_item', 'chat'] as const;
export type FavoriteItemType = typeof FAVORITE_ITEM_TYPE_OPTIONS[number];
export interface Favorite {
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
  items: Favorite[];
  pagination: PaginationMeta;
}
export interface DashboardStats {
  pending_tasks: number;
  completed_tasks_today: number;
  active_projects: number;
  total_clients: number;
  tasks_by_type: {
    Review: number;
    Approval: number;
    'Input Required': number;
  };
}
export const ACTIVITY_TYPE_OPTIONS = ['task_completed', 'task_assigned', 'project_created', 'chat_started'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['task', 'project', 'chat'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export interface Activity {
  id: string;
  activity_type: ActivityType;
  description: string;
  entity_type: EntityType;
  entity_id: string;
  created_at: string;
}
export interface ActivityListResponse {
  items: Activity[];
}
export interface Chat {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  is_archived: boolean;
  message_count: number;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ChatCreate {
  title?: string;
  project_id?: string | null;
}
export const CHAT_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatRole = typeof CHAT_ROLE_OPTIONS[number];
export interface ChatMessage {
  id: string;
  chat_id: string;
  role: ChatRole;
  content: string;
  created_at: string;
}
export interface ChatMessageCreate {
  content: string;
}
export interface ChatWithMessages {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  is_archived: boolean;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
}
export interface ChatListResponse {
  items: Chat[];
  pagination: PaginationMeta;
}
export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'task_completed', 'project_update', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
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
  unread_count: number;
  pagination: PaginationMeta;
}
export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url: string | null;
  created_at: string;
}