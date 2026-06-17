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

export const ACTIVITY_TYPE_OPTIONS = ['task_completed', 'task_assigned', 'project_created', 'chat_started'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];

export const RELATED_ENTITY_TYPE_OPTIONS = ['task', 'project', 'chat'] as const;
export type RelatedEntityType = typeof RELATED_ENTITY_TYPE_OPTIONS[number];

export const MARKETPLACE_CATEGORY_OPTIONS = ['AI Starter', 'Template', 'Tool', 'Integration'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];

export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const FAVORITE_ITEM_TYPE_OPTIONS = ['project', 'marketplace_item', 'chat'] as const;
export type FavoriteItemType = typeof FAVORITE_ITEM_TYPE_OPTIONS[number];

export const CHAT_MESSAGE_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatMessageRole = typeof CHAT_MESSAGE_ROLE_OPTIONS[number];

export interface TaskResponse {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string;
  step_name: string;
  journey_id: string | null;
  journey_name: string | null;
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

export interface GroupedTaskItemResponse {
  id: string;
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
  assigned_at: string;
}

export interface ProjectGroupResponse {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: GroupedTaskItemResponse[];
}

export interface ClientGroupResponse {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: ProjectGroupResponse[];
}

export interface GroupedTaskListResponse {
  clients: ClientGroupResponse[];
  pagination: PaginationMeta;
  total_tasks: number;
}

export interface TaskStatusUpdateRequest {
  status: TaskStatus;
}

export interface ClientResponse {
  id: string;
  name: string;
  task_count?: number;
}

export interface ClientListResponse {
  items: ClientResponse[];
}

export interface ProjectResponse {
  id: string;
  name: string;
  client_id: string;
  client_name?: string;
  task_count?: number;
}

export interface ProjectListResponse {
  items: ProjectResponse[];
}

export interface DashboardStatsResponse {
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

export interface ActivityItem {
  id: string;
  type: ActivityType;
  description: string;
  timestamp: string;
  related_entity_id: string | null;
  related_entity_type: RelatedEntityType | null;
}

export interface RecentActivityResponse {
  items: ActivityItem[];
}

export interface MarketplaceItemResponse {
  id: string;
  name: string;
  description: string;
  category: MarketplaceCategory;
  icon_url: string | null;
  popularity: number;
  is_favorited: boolean;
  created_at: string;
  updated_at: string;
}

export interface MarketplaceItemListResponse {
  items: MarketplaceItemResponse[];
  pagination: PaginationMeta;
}

export interface UserProjectResponse {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name: string;
  status: ProjectStatus;
  task_count?: number;
  pending_task_count?: number;
  is_favorited?: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserProjectListResponse {
  items: UserProjectResponse[];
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
  project_name: string | null;
  message_count?: number;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatMessageItem {
  id: string;
  role: ChatMessageRole;
  content: string;
  timestamp: string;
}

export interface ChatDetailResponse {
  id: string;
  title: string;
  is_archived: boolean;
  project_id: string | null;
  project_name: string | null;
  messages: ChatMessageItem[];
  created_at: string;
  updated_at: string;
}

export interface ChatListResponse {
  items: ChatResponse[];
  pagination: PaginationMeta;
}

export interface ChatCreateRequest {
  title?: string | null;
  project_id?: string | null;
  initial_message?: string | null;
}

export interface ChatUpdateRequest {
  title?: string;
  is_archived?: boolean;
}

export interface ChatMessageRequest {
  content: string;
  agent?: string | null;
}

export interface ChatMessageResponse {
  user_message: ChatMessageItem;
  assistant_message: ChatMessageItem;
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

export interface MarketplaceListParams {
  search?: string;
  category?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}

export interface UserProjectListParams {
  search?: string;
  client_id?: string;
  status?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}

export interface FavoriteListParams {
  item_type?: string;
  page?: number;
  page_size?: number;
}

export interface ChatListParams {
  search?: string;
  archived?: boolean;
  page?: number;
  page_size?: number;
}