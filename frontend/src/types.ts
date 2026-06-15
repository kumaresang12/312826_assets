export interface WorklistTask {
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

export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface WorklistTaskListResponse {
  items: WorklistTask[];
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
  pagination?: PaginationMeta;
}

export interface TaskStatusUpdateRequest {
  status: 'pending' | 'completed';
}

export interface FilterOption {
  id: string;
  name: string;
}

export interface WorklistFilterOptions {
  clients: FilterOption[];
  projects: FilterOption[];
  task_types: ('Review' | 'Approval' | 'Input Required')[];
}

export interface Client {
  id: string;
  name: string;
  description: string | null;
  industry: string | null;
  project_count?: number;
  created_at: string;
  updated_at: string;
}

export interface ClientCreateRequest {
  name: string;
  description?: string;
  industry?: string;
}

export interface ClientUpdateRequest {
  name?: string;
  description?: string;
  industry?: string;
}

export interface ClientListResponse {
  items: Client[];
  pagination: PaginationMeta;
}

export interface Project {
  id: string;
  client_id: string;
  client_name: string;
  name: string;
  description: string | null;
  status: 'active' | 'completed' | 'on_hold' | 'archived';
  step_count?: number;
  task_count?: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectStep {
  id: string;
  name: string;
  description: string | null;
  order_index: number;
  task_count?: number;
}

export interface ProjectDetail {
  id: string;
  client_id: string;
  client_name: string;
  name: string;
  description: string | null;
  status: 'active' | 'completed' | 'on_hold' | 'archived';
  steps: ProjectStep[];
  created_at: string;
  updated_at: string;
}

export interface ProjectCreateRequest {
  client_id: string;
  name: string;
  description?: string;
  status?: 'active' | 'completed' | 'on_hold' | 'archived';
}

export interface ProjectUpdateRequest {
  name?: string;
  description?: string;
  status?: 'active' | 'completed' | 'on_hold' | 'archived';
}

export interface ProjectListResponse {
  items: Project[];
  pagination: PaginationMeta;
}

export interface DashboardStats {
  pending_tasks: number;
  completed_tasks_today: number;
  active_projects: number;
  total_clients: number;
  tasks_by_type: {
    Review?: number;
    Approval?: number;
    'Input Required'?: number;
  };
}

export interface ActivityItem {
  id: string;
  activity_type: 'task_completed' | 'task_assigned' | 'project_created' | 'chat_started';
  description: string;
  entity_type: 'task' | 'project' | 'chat' | null;
  entity_id: string | null;
  timestamp: string;
}

export interface RecentActivityResponse {
  items: ActivityItem[];
}

export interface MarketplaceItem {
  id: string;
  name: string;
  category: 'ai_starter' | 'template' | 'tool' | 'integration';
  short_description: string;
  icon_url: string | null;
  popularity_score: number;
  is_featured: boolean;
  created_at: string;
}

export interface MarketplaceItemDetail {
  id: string;
  name: string;
  category: 'ai_starter' | 'template' | 'tool' | 'integration';
  short_description: string;
  full_description: string;
  icon_url: string | null;
  documentation_url: string | null;
  features?: string[];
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
  item_type: 'project' | 'marketplace_item' | 'chat';
  item_id: string;
  item_name: string;
  created_at: string;
}

export interface FavoriteCreateRequest {
  item_type: 'project' | 'marketplace_item' | 'chat';
  item_id: string;
}

export interface FavoriteListResponse {
  items: Favorite[];
  pagination: PaginationMeta;
}

export interface Chat {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  is_archived: boolean;
  last_message_at: string | null;
  message_count?: number;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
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

export interface ChatCreateRequest {
  title?: string;
  project_id?: string | null;
  initial_message?: string;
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

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url: string | null;
  created_at: string;
}

export interface ChatListResponse {
  items: Chat[];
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
  page?: number;
}