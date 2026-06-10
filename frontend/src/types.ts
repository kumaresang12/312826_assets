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
  status?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
  view?: string;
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
  id: string;
  name: string;
  client_id?: string;
}
export interface TaskFilterOptions {
  clients: TaskFilterOption[];
  projects: TaskFilterOption[];
  task_types: TaskType[];
}
export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'on_hold', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export interface Client {
  id: string;
  name: string;
  description: string | null;
  industry: string | null;
  logo_url: string | null;
  project_count: number;
  created_at: string;
  updated_at: string;
}
export interface ClientCreate {
  name: string;
  description?: string;
  industry?: string;
  logo_url?: string;
}
export interface ClientUpdate {
  name?: string;
  description?: string;
  industry?: string;
  logo_url?: string;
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
  is_favorite: boolean;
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
export interface DashboardStats {
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  total_projects: number;
  active_projects: number;
  total_clients: number;
  tasks_by_type?: { Review?: number; Approval?: number; 'Input Required'?: number };
}
export const ACTIVITY_TYPE_OPTIONS = ['task_completed', 'task_assigned', 'project_created', 'chat_created'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];
export interface RecentActivity {
  id: string;
  type: ActivityType;
  title: string;
  description: string;
  reference_id: string | null;
  reference_type: 'task' | 'project' | 'chat' | null;
  timestamp: string;
}
export interface RecentActivityResponse {
  items: RecentActivity[];
}
export const MARKETPLACE_CATEGORY_OPTIONS = ['ai_starter', 'template', 'integration', 'tool'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export interface MarketplaceItem {
  id: string;
  name: string;
  category: MarketplaceCategory;
  description: string;
  short_description: string | null;
  icon_url: string | null;
  is_featured: boolean;
  popularity_score: number;
  install_count: number;
  tags: string[];
  created_at: string;
}
export interface MarketplaceItemListResponse {
  items: MarketplaceItem[];
  pagination: PaginationMeta;
}
export interface InstallMarketplaceItem {
  project_id?: string;
}
export interface InstalledItem {
  id: string;
  marketplace_item_id: string;
  project_id: string | null;
  installed_at: string;
}
export const FAVORITE_TYPE_OPTIONS = ['project', 'marketplace_item', 'chat'] as const;
export type FavoriteType = typeof FAVORITE_TYPE_OPTIONS[number];
export interface Favorite {
  id: string;
  type: FavoriteType;
  reference_id: string;
  reference_name: string;
  created_at: string;
}
export interface FavoriteCreate {
  type: FavoriteType;
  reference_id: string;
}
export interface FavoriteListResponse {
  items: Favorite[];
  pagination: PaginationMeta;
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
  title: string;
  project_id?: string;
}
export interface ChatUpdate {
  title?: string;
}
export interface ChatListResponse {
  items: Chat[];
  pagination: PaginationMeta;
}
export const MESSAGE_ROLE_OPTIONS = ['user', 'assistant', 'system'] as const;
export type MessageRole = typeof MESSAGE_ROLE_OPTIONS[number];
export interface ChatMessage {
  id: string;
  chat_id: string;
  role: MessageRole;
  content: string;
  created_at: string;
}
export interface ChatMessageCreate {
  content: string;
  agent_type?: string;
}
export interface ChatMessageListResponse {
  items: ChatMessage[];
  pagination: PaginationMeta;
}
export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'task_completed', 'mention', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  reference_id: string | null;
  reference_type: 'task' | 'project' | 'chat' | null;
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
export interface UserProfileUpdate {
  name?: string;
  role?: string;
  avatar_url?: string;
}
export const THEME_OPTIONS = ['light', 'dark', 'system'] as const;
export type Theme = typeof THEME_OPTIONS[number];
export const VIEW_OPTIONS = ['flat', 'grouped'] as const;
export type ViewMode = typeof VIEW_OPTIONS[number];
export interface UserPreferences {
  id: string;
  theme: Theme;
  notifications_enabled: boolean;
  default_view: ViewMode;
}
export interface UserPreferencesUpdate {
  theme?: Theme;
  notifications_enabled?: boolean;
  default_view?: ViewMode;
}