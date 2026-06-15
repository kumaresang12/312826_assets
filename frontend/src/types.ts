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
export interface Task {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string;
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
  assigned_to: string;
  assigned_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface TaskStatusUpdate {
  status: TaskStatus;
}
export interface TaskListResponse {
  items: Task[];
  pagination: PaginationMeta;
}
export interface TaskListParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: TaskType[];
  status?: TaskStatus;
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
  group_by?: 'client';
}
export interface GroupedTask {
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
  task_id: string;
}
export interface ProjectGroup {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: GroupedTask[];
}
export interface ClientGroup {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: ProjectGroup[];
}
export interface GroupedTasksResponse {
  clients: ClientGroup[];
  total_tasks: number;
  total_clients: number;
  pagination: PaginationMeta;
}
export interface Client {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}
export interface ClientCreate {
  name: string;
  description?: string;
}
export interface ClientListResponse {
  items: Client[];
  pagination: PaginationMeta;
}
export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export interface Project {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name: string;
  status: ProjectStatus;
  is_favorite: boolean;
  task_count: number;
  completed_task_count: number;
  created_at: string;
  updated_at: string;
}
export interface ProjectCreate {
  name: string;
  description?: string;
  client_id: string;
}
export interface ProjectUpdate {
  name?: string;
  description?: string;
  status?: ProjectStatus;
}
export interface ProjectListResponse {
  items: Project[];
  pagination: PaginationMeta;
}
export interface DashboardSummary {
  pending_tasks: number;
  completed_tasks_today: number;
  active_projects: number;
  total_clients: number;
  tasks_by_type: {
    Review: number;
    Approval: number;
    'Input Required': number;
  };
  recent_tasks: Task[];
}
export const MARKETPLACE_CATEGORY_OPTIONS = ['ai_starter', 'template', 'tool', 'integration'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export interface MarketplaceItem {
  id: string;
  name: string;
  description: string;
  category: MarketplaceCategory;
  icon_url: string | null;
  popularity_score: number;
  is_favorite: boolean;
  tags: string[];
  created_at: string;
  updated_at: string;
}
export interface MarketplaceItemListResponse {
  items: MarketplaceItem[];
  pagination: PaginationMeta;
}
export const FAVORITE_TYPE_OPTIONS = ['project', 'marketplace_item'] as const;
export type FavoriteType = typeof FAVORITE_TYPE_OPTIONS[number];
export interface FavoriteItem {
  id: string;
  type: FavoriteType;
  name: string;
  description: string | null;
  favorited_at: string;
}
export interface FavoritesListResponse {
  items: FavoriteItem[];
  pagination: PaginationMeta;
}
export interface Chat {
  id: string;
  title: string;
  project_id: string | null;
  is_archived: boolean;
  message_count: number;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ChatCreate {
  title?: string;
  project_id?: string;
}
export const MESSAGE_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type MessageRole = typeof MESSAGE_ROLE_OPTIONS[number];
export interface Message {
  id: string;
  chat_id: string;
  role: MessageRole;
  content: string;
  created_at: string;
}
export const AGENT_TYPE_OPTIONS = ['auto', 'reinvent', 'analyze', 'create'] as const;
export type AgentType = typeof AGENT_TYPE_OPTIONS[number];
export interface MessageCreate {
  content: string;
  agent_type?: AgentType;
}
export interface MessagePair {
  user_message: Message;
  assistant_message: Message;
}
export interface ChatWithMessages {
  chat: Chat;
  messages: Message[];
}
export interface ChatListResponse {
  items: Chat[];
  pagination: PaginationMeta;
}
export interface FilterOptionItem {
  id: string;
  name: string;
}
export interface FilterOptions {
  clients: FilterOptionItem[];
  projects: FilterOptionItem[];
  task_types: TaskType[];
}
export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url: string | null;
}