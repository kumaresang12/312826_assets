export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['Pending', 'Completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const PROJECT_STATUS_OPTIONS = ['Active', 'On Hold', 'Completed', 'Archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const MARKETPLACE_CATEGORY_OPTIONS = ['AI Starter', 'Template', 'Tool', 'Integration'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];

export const FAVORITE_ITEM_TYPE_OPTIONS = ['project', 'marketplace_item', 'chat'] as const;
export type FavoriteItemType = typeof FAVORITE_ITEM_TYPE_OPTIONS[number];

export const CHAT_MESSAGE_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatMessageRole = typeof CHAT_MESSAGE_ROLE_OPTIONS[number];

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
  assigned_to_user_id: string;
  assigned_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorklistTaskStatusUpdate {
  status: TaskStatus;
}

export interface WorklistTaskListResponse {
  tasks: WorklistTask[];
  pagination: PaginationMeta;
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

export interface WorklistGroupedResponse {
  clients: ClientTaskGroup[];
  total_tasks: number;
  total_clients: number;
  pagination: PaginationMeta;
}

export interface WorklistFilterOption {
  id: string;
  name: string;
}

export interface WorklistProjectFilterOption {
  id: string;
  name: string;
  client_id: string;
}

export interface WorklistFilterOptions {
  clients: WorklistFilterOption[];
  projects: WorklistProjectFilterOption[];
  task_types: TaskType[];
}

export interface Client {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ClientCreate {
  name: string;
  description?: string | null;
}

export interface ClientUpdate {
  name?: string;
  description?: string | null;
  is_active?: boolean;
}

export interface ClientListResponse {
  clients: Client[];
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

export interface ProjectCreate {
  name: string;
  description?: string | null;
  client_id: string;
}

export interface ProjectUpdate {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
}

export interface ProjectDetail {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name: string;
  status: ProjectStatus;
  task_count: number;
  pending_task_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectListResponse {
  projects: Project[];
  pagination: PaginationMeta;
}

export interface DashboardStats {
  total_pending_tasks: number;
  total_completed_tasks: number;
  tasks_by_type: {
    review: number;
    approval: number;
    input_required: number;
  };
  active_projects_count: number;
  active_clients_count: number;
  tasks_completed_today: number;
  tasks_completed_this_week: number;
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

export interface MarketplaceItemListResponse {
  items: MarketplaceItem[];
  pagination: PaginationMeta;
}

export interface Favorite {
  id: string;
  user_id: string;
  item_type: FavoriteItemType;
  item_id: string;
  item_name: string;
  created_at: string;
}

export interface FavoriteCreate {
  item_type: FavoriteItemType;
  item_id: string;
}

export interface FavoriteListResponse {
  favorites: Favorite[];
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

export interface ChatCreate {
  title?: string;
  project_id?: string | null;
}

export interface ChatUpdate {
  title?: string;
  is_archived?: boolean;
}

export interface ChatMessage {
  id: string;
  chat_id: string;
  role: ChatMessageRole;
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

export interface ChatListResponse {
  chats: Chat[];
  pagination: PaginationMeta;
}

export interface User {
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
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
  view?: 'flat' | 'grouped';
}

export interface WorklistGroupedParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: TaskType[];
  clients_page?: number;
  clients_per_page?: number;
}