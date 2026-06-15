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

export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'on_hold', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const MARKETPLACE_CATEGORY_OPTIONS = ['ai_starter', 'template', 'tool', 'integration'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];

export const FAVORITE_ITEM_TYPE_OPTIONS = ['project', 'marketplace_item', 'chat'] as const;
export type FavoriteItemType = typeof FAVORITE_ITEM_TYPE_OPTIONS[number];

export const CHAT_MESSAGE_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatMessageRole = typeof CHAT_MESSAGE_ROLE_OPTIONS[number];

export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'task_completed', 'project_update', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];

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

export interface TaskStatusUpdateRequest {
  status: TaskStatus;
}

export interface TreeTaskItem {
  id: string;
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
}

export interface TreeProjectItem {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: TreeTaskItem[];
}

export interface TreeClientItem {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: TreeProjectItem[];
}

export interface WorklistTreeResponse {
  clients: TreeClientItem[];
  total_tasks: number;
  total_clients: number;
}

export interface FilterOption {
  id: string;
  name: string;
}

export interface FilterOptionsResponse {
  clients: FilterOption[];
  projects: FilterOption[];
  task_types: TaskType[];
}

export interface ClientResponse {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClientListResponse {
  items: ClientResponse[];
  pagination: PaginationMeta;
}

export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name: string;
  status: ProjectStatus;
  created_at: string;
  updated_at: string;
}

export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
}

export interface ProjectCreateRequest {
  name: string;
  description?: string | null;
  client_id: string;
}

export interface ProjectUpdateRequest {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
}

export interface DashboardStatsResponse {
  total_pending_tasks: number;
  total_completed_tasks: number;
  total_projects: number;
  total_clients: number;
  tasks_by_type: {
    Review: number;
    Approval: number;
    'Input Required': number;
  };
  recent_activity: WorklistTask[];
}

export interface MarketplaceItemResponse {
  id: string;
  name: string;
  description: string;
  category: MarketplaceCategory;
  icon_url: string | null;
  is_featured: boolean;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface MarketplaceItemListResponse {
  items: MarketplaceItemResponse[];
  pagination: PaginationMeta;
}

export interface FavoriteResponse {
  id: string;
  item_type: FavoriteItemType;
  item_id: string;
  item_name: string;
  created_at: string;
}

export interface FavoriteListResponse {
  items: FavoriteResponse[];
  pagination: PaginationMeta;
}

export interface FavoriteCreateRequest {
  item_type: FavoriteItemType;
  item_id: string;
}

export interface ChatResponse {
  id: string;
  title: string;
  is_archived: boolean;
  project_id: string | null;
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
  is_archived: boolean;
  project_id: string | null;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
}

export interface ChatListResponse {
  items: ChatResponse[];
  pagination: PaginationMeta;
}

export interface ChatCreateRequest {
  title?: string;
  project_id?: string | null;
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
  type: NotificationType;
  is_read: boolean;
  related_entity_type: string | null;
  related_entity_id: string | null;
  created_at: string;
}

export interface NotificationListResponse {
  items: NotificationResponse[];
  unread_count: number;
  pagination: PaginationMeta;
}

export interface WorklistTaskListParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: TaskType;
  status?: TaskStatus;
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
  view?: 'table' | 'tree';
}

export interface WorklistTreeParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: TaskType;
  status?: TaskStatus;
  clients_per_page?: number;
}