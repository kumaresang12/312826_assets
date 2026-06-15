export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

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

export interface WorklistGroupedResponse {
  clients: ClientTaskGroup[];
  total_tasks: number;
  total_clients: number;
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
  tasks: WorklistTask[];
}

export interface WorklistFilterOptions {
  clients: FilterOption[];
  projects: FilterOption[];
  task_types: TaskType[];
}

export interface FilterOption {
  id: string;
  name: string;
}

export interface ClientCreate {
  name: string;
  description?: string | null;
  industry?: string | null;
  contact_email?: string | null;
}

export interface ClientUpdate {
  name?: string;
  description?: string | null;
  industry?: string | null;
  contact_email?: string | null;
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
  client_id: string;
  description?: string | null;
  status?: ProjectStatus;
  start_date?: string | null;
  end_date?: string | null;
}

export interface ProjectUpdate {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
  start_date?: string | null;
  end_date?: string | null;
}

export interface ProjectResponse {
  id: string;
  name: string;
  client_id: string;
  client_name: string;
  description: string | null;
  status: ProjectStatus;
  start_date: string | null;
  end_date: string | null;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProjectDetailResponse {
  id: string;
  name: string;
  client_id: string;
  client_name: string;
  description: string | null;
  status: ProjectStatus;
  start_date: string | null;
  end_date: string | null;
  is_favorite: boolean;
  task_count: number;
  completed_task_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
}

export interface FavoriteResponse {
  id: string;
  project_id: string;
  project_name: string;
  client_name: string;
  added_at: string;
}

export interface FavoriteListResponse {
  items: FavoriteResponse[];
  pagination: PaginationMeta;
}

export interface DashboardSummaryResponse {
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  total_projects: number;
  active_projects: number;
  total_clients: number;
  tasks_by_type: {
    Review: number;
    Approval: number;
    'Input Required': number;
  };
}

export interface RecentActivityResponse {
  items: ActivityItem[];
}

export interface ActivityItem {
  id: string;
  activity_type: ActivityType;
  description: string;
  entity_type: EntityType;
  entity_id: string;
  occurred_at: string;
}

export interface MarketplaceItem {
  id: string;
  name: string;
  description: string;
  category: MarketplaceCategory;
  icon_url: string | null;
  popularity_score: number;
  created_at: string;
}

export interface MarketplaceItemListResponse {
  items: MarketplaceItem[];
  pagination: PaginationMeta;
}

export interface MarketplaceItemDetailResponse {
  id: string;
  name: string;
  description: string;
  long_description: string | null;
  category: MarketplaceCategory;
  icon_url: string | null;
  popularity_score: number;
  features: string[];
  version: string;
  documentation_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatCreate {
  title?: string | null;
  project_id?: string | null;
}

export interface ChatUpdate {
  title?: string;
  is_archived?: boolean;
}

export interface ChatResponse {
  id: string;
  title: string | null;
  project_id: string | null;
  project_name: string | null;
  is_archived: boolean;
  message_count: number;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatDetailResponse {
  id: string;
  title: string | null;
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

export interface ChatMessageResponse {
  user_message: ChatMessage;
  assistant_message: ChatMessage;
}

export interface UserProfileResponse {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url: string | null;
  created_at: string;
}

export interface NotificationResponse {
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
  items: NotificationResponse[];
  pagination: PaginationMeta;
  unread_count: number;
}

export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['Mark as Completed', 'Completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const PROJECT_STATUS_OPTIONS = ['Active', 'On Hold', 'Completed', 'Archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const MARKETPLACE_CATEGORY_OPTIONS = ['Template', 'Accelerator', 'Tool', 'Integration'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];

export const ACTIVITY_TYPE_OPTIONS = ['task_assigned', 'task_completed', 'project_created', 'chat_message'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];

export const ENTITY_TYPE_OPTIONS = ['task', 'project', 'chat'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];

export const CHAT_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatRole = typeof CHAT_ROLE_OPTIONS[number];

export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'task_completed', 'mention', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];

export interface WorklistTaskListParams {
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

export interface WorklistGroupedParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: string[];
  clients_per_page?: number;
}