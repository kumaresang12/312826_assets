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
export interface Task {
  id: string;
  client_id?: string;
  client_name: string;
  project_id?: string;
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
export interface TaskListResponse {
  items: Task[];
  pagination: PaginationMeta;
}
export interface TaskListParams {
  search?: string;
  client_name?: string[];
  project_name?: string[];
  task_type?: TaskType[];
  status?: TaskStatus;
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
  view?: 'flat' | 'grouped';
}
export interface GroupedProject {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: Task[];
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
  pagination: PaginationMeta;
}
export interface TaskFilterOption {
  id?: string;
  name?: string;
}
export interface TaskFilterOptions {
  clients: TaskFilterOption[];
  projects: TaskFilterOption[];
  task_types: TaskType[];
}
export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'on_hold', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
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
export interface Client {
  id: string;
  name: string;
  description: string | null;
  industry: string | null;
  project_count?: number;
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
export const MARKETPLACE_CATEGORY_OPTIONS = ['ai_starter', 'template', 'tool', 'integration'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export interface MarketplaceItem {
  id: string;
  name: string;
  description: string | null;
  category: MarketplaceCategory;
  icon_url: string | null;
  popularity_score: number;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
}
export interface MarketplaceListResponse {
  items: MarketplaceItem[];
  pagination: PaginationMeta;
}
export const FAVORITE_ITEM_TYPE_OPTIONS = ['project', 'marketplace_item', 'chat'] as const;
export type FavoriteItemType = typeof FAVORITE_ITEM_TYPE_OPTIONS[number];
export interface Favorite {
  id: string;
  item_type: FavoriteItemType;
  item_id: string;
  item_name?: string;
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
  tasks_by_type?: {
    Review?: number;
    Approval?: number;
    'Input Required'?: number;
  };
}
export const ACTIVITY_TYPE_OPTIONS = ['task_completed', 'task_assigned', 'project_created', 'chat_started'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];
export interface Activity {
  id: string;
  activity_type: ActivityType;
  description: string;
  entity_type: string | null;
  entity_id: string | null;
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
  message_count?: number;
  created_at: string;
  updated_at: string;
}
export interface ChatCreate {
  title: string;
  project_id?: string;
}
export interface ChatUpdate {
  title?: string;
}
export interface ChatArchiveRequest {
  is_archived: boolean;
}
export const CHAT_MESSAGE_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatMessageRole = typeof CHAT_MESSAGE_ROLE_OPTIONS[number];
export interface ChatMessage {
  id: string;
  chat_id: string;
  role: ChatMessageRole;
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
export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'task_completed', 'mention', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export interface Notification {
  id: string;
  title: string;
  message: string;
  notification_type?: NotificationType;
  is_read: boolean;
  entity_type: string | null;
  entity_id: string | null;
  created_at: string;
}
export interface NotificationListResponse {
  items: Notification[];
  pagination: PaginationMeta;
  unread_count: number;
}
export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url: string | null;
}