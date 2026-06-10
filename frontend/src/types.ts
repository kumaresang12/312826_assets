export interface Task {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string;
  step_name: string;
  task_type: 'Review' | 'Approval' | 'Input Required';
  status: 'Pending' | 'Completed';
  assigned_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface TaskStatusUpdate {
  status: 'Pending' | 'Completed';
}
export interface TaskListResponse {
  items: Task[];
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface TaskFilterOptions {
  clients: { id: string; name: string }[];
  projects: { id: string; name: string }[];
  task_types: ('Review' | 'Approval' | 'Input Required')[];
}
export interface Client {
  id: string;
  name: string;
  description: string | null;
  industry: string | null;
  project_count: number;
  task_count: number;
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
  status: 'Active' | 'Completed' | 'On Hold' | 'Archived';
  step_count: number;
  task_count: number;
  created_at: string;
  updated_at: string;
}
export interface ProjectCreate {
  name: string;
  description?: string;
  client_id: string;
  status?: 'Active' | 'Completed' | 'On Hold' | 'Archived';
}
export interface ProjectUpdate {
  name?: string;
  description?: string;
  status?: 'Active' | 'Completed' | 'On Hold' | 'Archived';
}
export interface ProjectListResponse {
  items: Project[];
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface MarketplaceItem {
  id: string;
  name: string;
  description: string;
  category: 'AI Starter' | 'Template' | 'Tool' | 'Integration';
  icon_url: string | null;
  popularity_score: number;
  is_featured: boolean;
  tags: string[];
  created_at: string;
  updated_at: string;
}
export interface MarketplaceItemListResponse {
  items: MarketplaceItem[];
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface Favorite {
  id: string;
  item_type: 'project' | 'marketplace_item' | 'chat';
  item_id: string;
  item_name: string;
  created_at: string;
}
export interface FavoriteCreate {
  item_type: 'project' | 'marketplace_item' | 'chat';
  item_id: string;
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
  initial_message?: string | null;
}
export interface ChatUpdate {
  title?: string;
}
export interface ChatListResponse {
  items: Chat[];
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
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
export interface DashboardStats {
  pending_tasks: number;
  completed_tasks_today: number;
  active_projects: number;
  total_clients: number;
  recent_chats: number;
  tasks_by_type: Record<string, number>;
  tasks_by_client: { client_name: string; count: number }[];
}
export interface RecentActivity {
  id: string;
  activity_type: 'task_completed' | 'task_assigned' | 'project_created' | 'chat_started' | 'project_updated';
  description: string;
  entity_type: 'task' | 'project' | 'chat';
  entity_id: string;
  entity_name: string;
  created_at: string;
}
export interface RecentActivityResponse {
  items: RecentActivity[];
}
export interface Notification {
  id: string;
  title: string;
  message: string;
  notification_type: 'task_assigned' | 'task_due' | 'project_update' | 'system';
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
  created_at: string;
}
export interface TaskListParams {
  search?: string;
  client_name?: string[];
  project_name?: string[];
  task_type?: string[];
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
  view?: string;
}
export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['Pending', 'Completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const PROJECT_STATUS_OPTIONS = ['Active', 'Completed', 'On Hold', 'Archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const MARKETPLACE_CATEGORY_OPTIONS = ['AI Starter', 'Template', 'Tool', 'Integration'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export const FAVORITE_ITEM_TYPE_OPTIONS = ['project', 'marketplace_item', 'chat'] as const;
export type FavoriteItemType = typeof FAVORITE_ITEM_TYPE_OPTIONS[number];