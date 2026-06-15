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

export const SORT_BY_OPTIONS = ['client_name', 'project_name', 'step_name', 'task_type', 'assigned_at'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export const VIEW_OPTIONS = ['flat', 'grouped'] as const;
export type ViewMode = typeof VIEW_OPTIONS[number];

export const MARKETPLACE_CATEGORY_OPTIONS = ['ai_starter', 'template', 'accelerator', 'tool'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];

export const FAVORITE_ITEM_TYPE_OPTIONS = ['project', 'marketplace_item', 'chat'] as const;
export type FavoriteItemType = typeof FAVORITE_ITEM_TYPE_OPTIONS[number];

export const CHAT_MESSAGE_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatMessageRole = typeof CHAT_MESSAGE_ROLE_OPTIONS[number];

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
  items: WorklistTaskResponse[];
  pagination: PaginationMeta;
}

export interface WorklistTaskStatusUpdate {
  status: TaskStatus;
}

export interface ProjectGroupTasks {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: WorklistTaskResponse[];
}

export interface ClientGroupTasks {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: ProjectGroupTasks[];
}

export interface WorklistGroupedResponse {
  clients: ClientGroupTasks[];
  total_tasks: number;
  total_clients: number;
}

export interface ClientResponse {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface ClientListResponse {
  items: ClientResponse[];
}

export interface ProjectCreate {
  name: string;
  client_id: string;
  description?: string | null;
}

export interface ProjectResponse {
  id: string;
  name: string;
  client_id: string;
  client_name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectListResponse {
  items: ProjectResponse[];
}

export interface DashboardSummaryResponse {
  total_pending_tasks: number;
  total_completed_tasks: number;
  tasks_by_type: {
    review: number;
    approval: number;
    input_required: number;
  };
  recent_projects: ProjectResponse[];
  recent_tasks: WorklistTaskResponse[];
}

export interface MarketplaceItemResponse {
  id: string;
  name: string;
  description: string;
  category: MarketplaceCategory;
  icon_url: string | null;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
}

export interface MarketplaceItemListResponse {
  items: MarketplaceItemResponse[];
  pagination: PaginationMeta;
}

export interface FavoriteCreate {
  item_type: FavoriteItemType;
  item_id: string;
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
}

export interface ChatCreate {
  title?: string | null;
  project_id?: string | null;
}

export interface ChatUpdate {
  title?: string | null;
  archived?: boolean | null;
}

export interface ChatResponse {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  archived: boolean;
  message_count: number;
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
  id: string;
  chat_id: string;
  role: ChatMessageRole;
  content: string;
  created_at: string;
}

export interface ChatDetailResponse {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  archived: boolean;
  messages: ChatMessageResponse[];
  created_at: string;
  updated_at: string;
}

export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url: string | null;
  created_at: string;
}

export interface WorklistTaskListParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: TaskType[];
  status?: TaskStatus;
  sort_by?: SortBy;
  order?: Order;
  page?: number;
  page_size?: number;
  view?: ViewMode;
}

export interface WorklistGroupedParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: TaskType[];
  clients_per_page?: number;
}

export interface MarketplaceListParams {
  search?: string;
  category?: MarketplaceCategory;
  page?: number;
  page_size?: number;
}

export interface ChatListParams {
  search?: string;
  archived?: boolean;
  page?: number;
  page_size?: number;
}