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

export const PROJECT_STATUS_OPTIONS = ['Active', 'Completed', 'On Hold', 'Archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const MARKETPLACE_CATEGORY_OPTIONS = ['AI Starter', 'Template', 'Tool', 'Integration'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];

export const FAVORITE_ITEM_TYPE_OPTIONS = ['project', 'journey', 'marketplace_item'] as const;
export type FavoriteItemType = typeof FAVORITE_ITEM_TYPE_OPTIONS[number];

export const ACTIVITY_TYPE_OPTIONS = ['task_completed', 'task_assigned', 'project_created', 'chat_message'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];

export const ENTITY_TYPE_OPTIONS = ['task', 'project', 'chat'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];

export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'task_completed', 'project_update', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];

export const NOTIFICATION_ENTITY_TYPE_OPTIONS = ['task', 'project', 'system'] as const;
export type NotificationEntityType = typeof NOTIFICATION_ENTITY_TYPE_OPTIONS[number];

export const CHAT_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatRole = typeof CHAT_ROLE_OPTIONS[number];

export const THEME_OPTIONS = ['light', 'dark', 'auto'] as const;
export type Theme = typeof THEME_OPTIONS[number];

export interface WorklistTask {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  journey_id: string;
  step_id: string;
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
  assigned_to_user_id: string;
  assigned_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorklistTaskListResponse {
  items: WorklistTask[];
  pagination: PaginationMeta;
}

export interface WorklistTaskSummary {
  id: string;
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
}

export interface WorklistProjectGroup {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: WorklistTaskSummary[];
}

export interface WorklistClientGroup {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: WorklistProjectGroup[];
}

export interface WorklistGroupedResponse {
  clients: WorklistClientGroup[];
  total_tasks: number;
  total_clients: number;
  pagination: PaginationMeta;
}

export interface FilterOption {
  id: string;
  name: string;
}

export interface WorklistFilterOptions {
  clients: FilterOption[];
  projects: FilterOption[];
  task_types: TaskType[];
}

export interface TaskStatusUpdateRequest {
  status: TaskStatus;
}

export interface Client {
  id: string;
  name: string;
  description: string | null;
  industry: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ClientCreateRequest {
  name: string;
  description?: string;
  industry?: string;
}

export interface ClientUpdateRequest {
  name?: string;
  description?: string;
  industry?: string;
  is_active?: boolean;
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
  created_at: string;
  updated_at: string;
}

export interface ProjectDetail {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name: string;
  status: ProjectStatus;
  journey_count: number;
  task_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreateRequest {
  name: string;
  description?: string;
  client_id: string;
  status?: ProjectStatus;
}

export interface ProjectUpdateRequest {
  name?: string;
  description?: string;
  status?: ProjectStatus;
}

export interface ProjectListResponse {
  items: Project[];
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

export interface RecentActivity {
  id: string;
  activity_type: ActivityType;
  description: string;
  entity_type: EntityType;
  entity_id: string;
  created_at: string;
}

export interface RecentActivityResponse {
  items: RecentActivity[];
}

export interface Favorite {
  id: string;
  user_id: string;
  item_type: FavoriteItemType;
  item_id: string;
  item_name: string;
  created_at: string;
}

export interface FavoriteCreateRequest {
  item_type: FavoriteItemType;
  item_id: string;
}

export interface FavoriteListResponse {
  items: Favorite[];
  pagination: PaginationMeta;
}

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

export interface MarketplaceItemDetail {
  id: string;
  name: string;
  description: string;
  long_description: string | null;
  category: MarketplaceCategory;
  icon_url: string | null;
  popularity_score: number;
  is_featured: boolean;
  features: string[];
  use_cases: string[];
  created_at: string;
  updated_at: string;
}

export interface MarketplaceItemListResponse {
  items: MarketplaceItem[];
  pagination: PaginationMeta;
}

export interface Chat {
  id: string;
  title: string;
  user_id: string;
  project_id: string | null;
  project_name: string | null;
  is_archived: boolean;
  message_count: number;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  chat_id: string;
  role: ChatRole;
  content: string;
  created_at: string;
}

export interface ChatDetail {
  id: string;
  title: string;
  user_id: string;
  project_id: string | null;
  project_name: string | null;
  is_archived: boolean;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
}

export interface ChatCreateRequest {
  title?: string;
  project_id?: string;
}

export interface ChatUpdateRequest {
  title?: string;
  is_archived?: boolean;
}

export interface ChatMessageCreateRequest {
  content: string;
}

export interface ChatMessageResponse {
  user_message: ChatMessage;
  assistant_message: ChatMessage;
}

export interface ChatListResponse {
  items: Chat[];
  pagination: PaginationMeta;
}

export interface UserPreferences {
  theme: Theme;
  notifications_enabled: boolean;
  email_notifications: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  job_title: string | null;
  avatar_url: string | null;
  preferences: UserPreferences;
  created_at: string;
  updated_at: string;
}

export interface UserProfileUpdateRequest {
  full_name?: string;
  job_title?: string;
  avatar_url?: string;
  preferences?: UserPreferences;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  notification_type: NotificationType;
  is_read: boolean;
  entity_type: NotificationEntityType | null;
  entity_id: string | null;
  created_at: string;
}

export interface NotificationListResponse {
  items: Notification[];
  unread_count: number;
  pagination: PaginationMeta;
}

export interface WorklistTaskListParams {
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

export interface WorklistGroupedParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: TaskType;
  clients_per_page?: number;
  page?: number;
}