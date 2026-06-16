export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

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

export interface TaskStatusUpdateRequest {
  status: TaskStatus;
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
  tasks: TaskResponse[];
}

export interface GroupedTasksResponse {
  clients: ClientTaskGroup[];
  summary: {
    total_tasks?: number;
    total_clients?: number;
  };
  pagination: PaginationMeta;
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

export interface DashboardSummaryResponse {
  pending_tasks: number;
  completed_tasks_today: number;
  completed_tasks_week?: number;
  total_projects: number;
  upcoming_deadlines: number;
  tasks_by_type?: {
    Review?: number;
    Approval?: number;
    'Input Required'?: number;
  };
}

export const ACTIVITY_TYPE_OPTIONS = ['task_completed', 'task_assigned', 'project_created', 'chat_started'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];

export const ENTITY_TYPE_OPTIONS = ['task', 'project', 'chat'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];

export interface ActivityItem {
  id: string;
  activity_type: ActivityType;
  description: string;
  entity_type?: EntityType;
  entity_id?: string;
  timestamp: string;
}

export interface RecentActivityResponse {
  items: ActivityItem[];
}

export const MARKETPLACE_CATEGORY_OPTIONS = ['AI Starters', 'Templates', 'Tools', 'Integrations'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];

export interface MarketplaceItemResponse {
  id: string;
  name: string;
  category: MarketplaceCategory;
  description: string;
  short_description?: string;
  icon_url: string | null;
  is_featured?: boolean;
  usage_count?: number;
  created_at: string;
}

export interface MarketplaceItemListResponse {
  items: MarketplaceItemResponse[];
  pagination: PaginationMeta;
}

export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export interface UserProjectResponse {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name?: string;
  status: ProjectStatus;
  task_count?: number;
  pending_task_count?: number;
  created_at: string;
  updated_at: string;
}

export interface UserProjectListResponse {
  items: UserProjectResponse[];
  pagination: PaginationMeta;
}

export interface CreateProjectRequest {
  name: string;
  description: string | null;
  client_id: string;
}

export interface UpdateProjectRequest {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
}

export const FAVORITE_ITEM_TYPE_OPTIONS = ['project', 'marketplace_item', 'chat'] as const;
export type FavoriteItemType = typeof FAVORITE_ITEM_TYPE_OPTIONS[number];

export interface FavoriteResponse {
  id: string;
  item_type: FavoriteItemType;
  item_id: string;
  item_name: string;
  item_description: string | null;
  created_at: string;
}

export interface FavoriteListResponse {
  items: FavoriteResponse[];
  pagination: PaginationMeta;
}

export interface AddFavoriteRequest {
  item_type: FavoriteItemType;
  item_id: string;
}

export interface ChatResponse {
  id: string;
  title: string;
  is_archived: boolean;
  message_count?: number;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatListResponse {
  items: ChatResponse[];
  pagination: PaginationMeta;
}

export const CHAT_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatRole = typeof CHAT_ROLE_OPTIONS[number];

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  timestamp: string;
}

export interface ChatDetailResponse {
  id: string;
  title: string;
  is_archived: boolean;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
}

export interface CreateChatRequest {
  title?: string | null;
  initial_message?: string | null;
}

export interface UpdateChatRequest {
  title?: string;
  is_archived?: boolean;
}

export interface UserProfileResponse {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url: string | null;
  created_at: string;
}