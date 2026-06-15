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

export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'on_hold', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const MARKETPLACE_CATEGORY_OPTIONS = ['template', 'solution', 'accelerator', 'integration'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];

export const FAVORITE_ENTITY_TYPE_OPTIONS = ['project', 'marketplace_item', 'client'] as const;
export type FavoriteEntityType = typeof FAVORITE_ENTITY_TYPE_OPTIONS[number];

export const ACTIVITY_TYPE_OPTIONS = ['task_completed', 'task_assigned', 'project_created', 'chat_started'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];

export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'task_completed', 'mention', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];

export const CHAT_MESSAGE_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatMessageRole = typeof CHAT_MESSAGE_ROLE_OPTIONS[number];

export const INSTALL_STATUS_OPTIONS = ['installed', 'pending', 'failed'] as const;
export type InstallStatus = typeof INSTALL_STATUS_OPTIONS[number];

export interface WorklistTask {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string;
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
  assigned_to_id: string;
  assigned_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorklistTaskResponse {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string;
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
  assigned_to_id: string;
  assigned_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorklistTaskListResponse {
  items: WorklistTask[];
  pagination: PaginationMeta;
}

export interface WorklistTaskStatusUpdate {
  status: TaskStatus;
}

export interface WorklistGroupedTask {
  id: string;
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
}

export interface WorklistGroupedProject {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: WorklistGroupedTask[];
}

export interface WorklistGroupedClient {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: WorklistGroupedProject[];
}

export interface WorklistGroupedResponse {
  clients: WorklistGroupedClient[];
  total_tasks: number;
  total_clients: number;
  pagination: PaginationMeta;
}

export interface WorklistFilterOptions {
  clients: { id: string; name: string }[];
  projects: { id: string; name: string; client_id: string }[];
  task_types: TaskType[];
}

export interface ClientCreate {
  name: string;
  description?: string;
  industry?: string;
  contact_email?: string;
}

export interface ClientUpdate {
  name?: string;
  description?: string;
  industry?: string;
  contact_email?: string;
}

export interface ClientResponse {
  id: string;
  name: string;
  description: string | null;
  industry: string | null;
  contact_email: string | null;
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
  description?: string;
  client_id: string;
  status?: ProjectStatus;
}

export interface ProjectUpdate {
  name?: string;
  description?: string;
  status?: ProjectStatus;
}

export interface ProjectResponse {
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

export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
}

export interface DashboardStatsResponse {
  total_pending_tasks: number;
  total_completed_tasks: number;
  tasks_by_type: {
    review: number;
    approval: number;
    input_required: number;
  };
  active_projects: number;
  active_clients: number;
  tasks_completed_this_week: number;
}

export interface RecentActivity {
  id: string;
  activity_type: ActivityType;
  description: string;
  entity_id: string;
  entity_type: string;
  timestamp: string;
}

export interface RecentActivityResponse {
  items: RecentActivity[];
}

export interface MarketplaceItem {
  id: string;
  name: string;
  description: string;
  category: MarketplaceCategory;
  icon_url: string | null;
  popularity_score: number;
  install_count: number;
  is_installed: boolean;
  created_at: string;
}

export interface MarketplaceItemResponse {
  id: string;
  name: string;
  description: string;
  long_description: string;
  category: MarketplaceCategory;
  icon_url: string | null;
  screenshots: string[];
  popularity_score: number;
  install_count: number;
  is_installed: boolean;
  features: string[];
  requirements: string[];
  created_at: string;
  updated_at: string;
}

export interface MarketplaceItemListResponse {
  items: MarketplaceItem[];
  pagination: PaginationMeta;
}

export interface MarketplaceInstallRequest {
  project_id?: string;
}

export interface MarketplaceInstallResponse {
  installation_id: string;
  item_id: string;
  installed_at: string;
  status: InstallStatus;
}

export interface FavoriteCreate {
  entity_type: FavoriteEntityType;
  entity_id: string;
}

export interface FavoriteResponse {
  id: string;
  entity_type: FavoriteEntityType;
  entity_id: string;
  entity_name: string;
  created_at: string;
}

export interface FavoriteListResponse {
  items: FavoriteResponse[];
  pagination: PaginationMeta;
}

export interface ChatCreate {
  title?: string;
  project_id?: string;
  initial_message?: string;
}

export interface ChatUpdate {
  title?: string;
  is_archived?: boolean;
}

export interface ChatResponse {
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

export interface ChatMessage {
  id: string;
  role: ChatMessageRole;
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

export interface ChatListResponse {
  items: ChatResponse[];
  pagination: PaginationMeta;
}

export interface ChatMessageCreate {
  content: string;
}

export interface ChatMessageResponse {
  user_message: ChatMessage;
  assistant_message: ChatMessage;
}

export interface UserResponse {
  id: string;
  email: string;
  full_name: string;
  job_title: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserUpdate {
  full_name?: string;
  job_title?: string;
  avatar_url?: string;
}

export interface NotificationResponse {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  entity_type: string | null;
  entity_id: string | null;
  created_at: string;
}

export interface NotificationListResponse {
  items: NotificationResponse[];
  pagination: PaginationMeta;
}

export interface NotificationCountResponse {
  unread_count: number;
}

export interface WorklistTasksParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: TaskType;
  status?: TaskStatus;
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
  clients_page?: number;
  clients_per_page?: number;
}