export const TASK_TYPE_OPTIONS = ['review', 'approval', 'input_required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['pending', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'on_hold', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const MARKETPLACE_CATEGORY_OPTIONS = ['ai_starter', 'template', 'tool', 'integration'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];

export const CHAT_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatRole = typeof CHAT_ROLE_OPTIONS[number];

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

export interface WorklistTasksResponse {
  tasks: WorklistTask[];
  pagination: PaginationMeta;
}

export interface WorklistGroupedProject {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: WorklistTask[];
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
}

export interface UpdateTaskStatusRequest {
  status: TaskStatus;
}

export interface WorklistFilterOptionClient {
  id: string;
  name: string;
}

export interface WorklistFilterOptionProject {
  id: string;
  name: string;
  client_id: string;
}

export interface WorklistFilterOptions {
  clients: WorklistFilterOptionClient[];
  projects: WorklistFilterOptionProject[];
  task_types: TaskType[];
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

export interface ClientsResponse {
  clients: Client[];
  pagination: PaginationMeta;
}

export interface CreateClientRequest {
  name: string;
  description?: string;
  industry?: string;
}

export interface UpdateClientRequest {
  name?: string;
  description?: string;
  industry?: string;
  is_active?: boolean;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name: string;
  status: ProjectStatus;
  is_favorite: boolean;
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
  is_favorite: boolean;
  task_count: number;
  pending_task_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectsResponse {
  projects: Project[];
  pagination: PaginationMeta;
}

export interface CreateProjectRequest {
  name: string;
  description?: string;
  client_id: string;
  status?: ProjectStatus;
}

export interface UpdateProjectRequest {
  name?: string;
  description?: string;
  status?: ProjectStatus;
}

export interface FavoriteResponse {
  project_id: string;
  is_favorite: boolean;
}

export interface FavoritesResponse {
  projects: Project[];
  pagination: PaginationMeta;
}

export interface DashboardSummary {
  total_pending_tasks: number;
  tasks_by_type: {
    review: number;
    approval: number;
    input_required: number;
  };
  total_projects: number;
  active_projects: number;
  total_clients: number;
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

export interface MarketplaceItemDetail {
  id: string;
  name: string;
  description: string;
  long_description: string | null;
  category: MarketplaceCategory;
  icon_url: string | null;
  popularity_score: number;
  features: string[];
  created_at: string;
  updated_at: string;
}

export interface MarketplaceItemsResponse {
  items: MarketplaceItem[];
  pagination: PaginationMeta;
}

export interface Chat {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  is_archived: boolean;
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
  project_id: string | null;
  project_name: string | null;
  is_archived: boolean;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
}

export interface ChatsResponse {
  chats: Chat[];
  pagination: PaginationMeta;
}

export interface CreateChatRequest {
  title?: string;
  project_id?: string;
}

export interface UpdateChatRequest {
  title?: string;
  is_archived?: boolean;
}

export interface SendMessageRequest {
  content: string;
}

export interface ChatMessageResponse {
  user_message: ChatMessage;
  assistant_message: ChatMessage;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url: string | null;
  created_at: string;
}

export interface WorklistTasksParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: TaskType[];
  status?: TaskStatus;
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
  clients_per_page?: number;
}