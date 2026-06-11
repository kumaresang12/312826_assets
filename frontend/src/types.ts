export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['Pending', 'Completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const VIEW_OPTIONS = ['list', 'grouped'] as const;
export type ViewMode = typeof VIEW_OPTIONS[number];

export const SORT_BY_OPTIONS = ['assigned_at', 'client_name', 'project_name', 'step_name', 'task_type'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export const MARKETPLACE_CATEGORIES = ['Agent', 'Starter', 'Template', 'Tool'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORIES[number];

export const ENTITY_TYPES = ['project', 'task', 'marketplace_item', 'chat'] as const;
export type EntityType = typeof ENTITY_TYPES[number];

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface Pagination {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface Client {
  id: string;
  name: string;
  project_count?: number;
  task_count?: number;
  created_at?: string;
}

export interface Project {
  id: string;
  name: string;
  client_id: string;
  client_name?: string;
  description?: string | null;
  step_count?: number;
  task_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface ProjectCreateRequest {
  name: string;
  client_id: string;
  description?: string | null;
}

export interface ProjectUpdateRequest {
  name?: string;
  description?: string | null;
}

export interface ProjectListResponse {
  items: Project[];
  pagination: Pagination;
}

export interface Step {
  id: string;
  name: string;
  project_id: string;
  project_name?: string;
  is_deleted?: boolean;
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
  assigned_to_user_id?: string;
  assigned_at: string;
  completed_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface WorklistTaskStatusUpdateRequest {
  status: TaskStatus;
}

export interface WorklistGroup {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: {
    project_id: string;
    project_name: string;
    step_count: number;
    task_count: number;
    task_ids: string[];
  }[];
}

export interface WorklistTaskListResponse {
  items: WorklistTask[];
  pagination: Pagination;
  groups?: WorklistGroup[] | null;
}

export interface WorklistListParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: TaskType[];
  status?: TaskStatus[];
  view?: ViewMode;
  sort_by?: SortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}

export interface DashboardSummary {
  pending_tasks: number;
  completed_tasks: number;
  active_projects: number;
  active_clients: number;
  tasks_by_type?: {
    Review?: number;
    Approval?: number;
    'Input Required'?: number;
  };
}

export interface MarketplaceItem {
  id: string;
  name: string;
  description?: string | null;
  category: MarketplaceCategory;
  icon?: string | null;
  created_at?: string;
}

export interface MarketplaceListResponse {
  items: MarketplaceItem[];
  pagination: Pagination;
}

export interface Favorite {
  id: string;
  entity_type: EntityType;
  entity_id: string;
  label: string;
  created_at?: string;
}

export interface FavoriteCreateRequest {
  entity_type: EntityType;
  entity_id: string;
  label: string;
}

export interface FavoriteListResponse {
  items: Favorite[];
  pagination: Pagination;
}

export interface Chat {
  id: string;
  title: string;
  archived: boolean;
  last_message_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface ChatCreateRequest {
  title: string;
}

export interface ChatUpdateRequest {
  title?: string;
  archived?: boolean;
}

export interface ChatListResponse {
  items: Chat[];
  pagination: Pagination;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  read: boolean;
  created_at?: string;
}

export interface NotificationReadRequest {
  read: boolean;
}

export interface NotificationListResponse {
  items: Notification[];
  pagination: Pagination;
  unread_count: number;
}

export interface ProjectListParams {
  search?: string;
  client_id?: string;
  page?: number;
  page_size?: number;
}

export interface MarketplaceListParams {
  search?: string;
  category?: MarketplaceCategory[];
  page?: number;
  page_size?: number;
}

export interface FavoriteListParams {
  search?: string;
  entity_type?: EntityType[];
  page?: number;
  page_size?: number;
}

export interface ChatListParams {
  search?: string;
  archived?: boolean;
  page?: number;
  page_size?: number;
}

export interface NotificationListParams {
  unread_only?: boolean;
  page?: number;
  page_size?: number;
}