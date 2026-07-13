export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface WorklistTaskResponse {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string;
  step_name: string;
  task_type: 'Review' | 'Approval' | 'Input Required';
  status: 'pending' | 'completed';
  assigned_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorklistTaskListResponse {
  items: WorklistTaskResponse[];
  pagination: PaginationMeta;
}

export interface ClientGroupItem {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: ProjectGroupItem[];
}

export interface ProjectGroupItem {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: WorklistTaskResponse[];
}

export interface WorklistGroupedResponse {
  clients: ClientGroupItem[];
  total_tasks: number;
  total_clients: number;
}

export interface TaskStatusUpdateRequest {
  status: 'pending' | 'completed';
}

export interface FilterOption {
  id: string;
  name: string;
}

export interface ProjectFilterOption {
  id: string;
  name: string;
  client_id: string;
}

export interface WorklistFilterOptionsResponse {
  clients: FilterOption[];
  projects: ProjectFilterOption[];
  task_types: ('Review' | 'Approval' | 'Input Required')[];
}

export interface ClientResponse {
  id: string;
  name: string;
  description: string | null;
  industry: string | null;
  status: 'active' | 'inactive';
  project_count: number;
  created_at: string;
  updated_at: string;
}

export interface ClientListResponse {
  items: ClientResponse[];
  pagination: PaginationMeta;
}

export interface ClientCreateRequest {
  name: string;
  description?: string;
  industry?: string;
  status?: 'active' | 'inactive';
}

export interface ClientUpdateRequest {
  name?: string;
  description?: string;
  industry?: string;
  status?: 'active' | 'inactive';
}

export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name: string;
  status: 'active' | 'completed' | 'on_hold' | 'archived';
  start_date: string | null;
  end_date: string | null;
  task_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
}

export interface ProjectCreateRequest {
  name: string;
  description?: string;
  client_id: string;
  status?: 'active' | 'completed' | 'on_hold' | 'archived';
  start_date?: string;
  end_date?: string;
}

export interface ProjectUpdateRequest {
  name?: string;
  description?: string;
  status?: 'active' | 'completed' | 'on_hold' | 'archived';
  start_date?: string;
  end_date?: string;
}

export interface DashboardStatsResponse {
  pending_tasks: number;
  completed_tasks_today: number;
  active_projects: number;
  total_clients: number;
  tasks_by_type: {
    review: number;
    approval: number;
    input_required: number;
  };
}

export interface ActivityItem {
  id: string;
  type: 'task_completed' | 'task_assigned' | 'project_created' | 'chat_started';
  title: string;
  description: string;
  timestamp: string;
  related_id: string | null;
  related_type: string | null;
}

export interface RecentActivityResponse {
  items: ActivityItem[];
}

export interface MarketplaceItemResponse {
  id: string;
  name: string;
  description: string;
  category: 'ai_starter' | 'template' | 'accelerator' | 'integration';
  icon_url: string | null;
  rating: number | null;
  usage_count: number;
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
  item_type: 'project' | 'marketplace_item' | 'chat';
  item_id: string;
  item_name: string;
  created_at: string;
}

export interface FavoriteListResponse {
  items: FavoriteResponse[];
  pagination: PaginationMeta;
}

export interface FavoriteCreateRequest {
  item_type: 'project' | 'marketplace_item' | 'chat';
  item_id: string;
}

export interface ChatResponse {
  id: string;
  title: string;
  project_id: string | null;
  archived: boolean;
  message_count: number;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatMessageResponse {
  id: string;
  chat_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export interface ChatDetailResponse {
  id: string;
  title: string;
  project_id: string | null;
  archived: boolean;
  messages: ChatMessageResponse[];
  created_at: string;
  updated_at: string;
}

export interface ChatListResponse {
  items: ChatResponse[];
  pagination: PaginationMeta;
}

export interface ChatCreateRequest {
  title?: string;
  project_id?: string;
}

export interface ChatUpdateRequest {
  title?: string;
  archived?: boolean;
}

export interface ChatMessageCreateRequest {
  content: string;
}

export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url: string | null;
  created_at: string;
}

export interface NotificationResponse {
  id: string;
  type: 'task_assigned' | 'task_completed' | 'mention' | 'system';
  title: string;
  message: string;
  read: boolean;
  related_id: string | null;
  related_type: string | null;
  created_at: string;
}

export interface NotificationListResponse {
  items: NotificationResponse[];
  pagination: PaginationMeta;
  unread_count: number;
}

export interface WorklistTaskListParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: ('Review' | 'Approval' | 'Input Required')[];
  status?: 'pending' | 'completed';
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
  view?: 'flat' | 'grouped';
}

export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['pending', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const CLIENT_STATUS_OPTIONS = ['active', 'inactive'] as const;
export type ClientStatus = typeof CLIENT_STATUS_OPTIONS[number];

export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'on_hold', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const MARKETPLACE_CATEGORY_OPTIONS = ['ai_starter', 'template', 'accelerator', 'integration'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];

export const FAVORITE_TYPE_OPTIONS = ['project', 'marketplace_item', 'chat'] as const;
export type FavoriteType = typeof FAVORITE_TYPE_OPTIONS[number];