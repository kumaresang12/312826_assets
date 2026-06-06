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
export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['Pending', 'Completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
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
export interface GroupedTasksResponse {
  clients: ClientTaskGroup[];
  total_tasks: number;
  total_clients: number;
  page: number;
  page_size: number;
  total_pages: number;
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
  tasks: Task[];
}
export interface TaskFilterOptions {
  clients: { id: string; name: string }[];
  projects: { id: string; name: string }[];
  task_types: TaskType[];
}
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
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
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
export const PROJECT_STATUS_OPTIONS = ['Active', 'Completed', 'On Hold', 'Archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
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
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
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
export interface Activity {
  id: string;
  activity_type: 'task_completed' | 'task_assigned' | 'project_created' | 'chat_started';
  description: string;
  entity_type: 'task' | 'project' | 'chat';
  entity_id: string;
  created_at: string;
}
export interface ActivityListResponse {
  items: Activity[];
}
export interface MarketplaceItem {
  id: string;
  name: string;
  description: string;
  category: MarketplaceCategory;
  rating: number;
  downloads: number;
  author: string;
  icon_url: string | null;
  is_favorited: boolean;
  created_at: string;
  updated_at: string;
}
export const MARKETPLACE_CATEGORY_OPTIONS = ['AI Agents', 'Templates', 'Integrations', 'Analytics', 'Automation'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export interface MarketplaceItemListResponse {
  items: MarketplaceItem[];
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface Favorite {
  id: string;
  entity_type: FavoriteEntityType;
  entity_id: string;
  entity_name: string;
  created_at: string;
}
export const FAVORITE_ENTITY_TYPE_OPTIONS = ['project', 'marketplace_item', 'client'] as const;
export type FavoriteEntityType = typeof FAVORITE_ENTITY_TYPE_OPTIONS[number];
export interface FavoriteCreate {
  entity_type: FavoriteEntityType;
  entity_id: string;
}
export interface FavoriteListResponse {
  items: Favorite[];
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface Chat {
  id: string;
  title: string;
  project_id: string | null;
  is_archived: boolean;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ChatCreate {
  title?: string;
  project_id?: string;
}
export interface ChatUpdate {
  title?: string;
  is_archived?: boolean;
}
export interface ChatMessage {
  id: string;
  chat_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}
export interface ChatWithMessages {
  id: string;
  title: string;
  project_id: string | null;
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
export interface ChatListResponse {
  items: Chat[];
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface Notification {
  id: string;
  title: string;
  message: string;
  notification_type: 'task_assigned' | 'task_completed' | 'mention' | 'system';
  is_read: boolean;
  entity_type: 'task' | 'project' | 'chat' | null;
  entity_id: string | null;
  created_at: string;
}
export interface NotificationListResponse {
  items: Notification[];
  unread_count: number;
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url: string | null;
}
export interface TaskListParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: TaskType;
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
  view?: 'flat' | 'grouped';
}
export interface GroupedTasksParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: TaskType;
  page?: number;
  page_size?: number;
}