export const TASK_TYPE_OPTIONS = ['review', 'approval', 'input_required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const MARKETPLACE_CATEGORY_OPTIONS = ['ai_starter', 'template', 'tool', 'integration'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export const FAVORITE_ITEM_TYPE_OPTIONS = ['marketplace_item', 'project'] as const;
export type FavoriteItemType = typeof FAVORITE_ITEM_TYPE_OPTIONS[number];
export const CHAT_MESSAGE_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatMessageRole = typeof CHAT_MESSAGE_ROLE_OPTIONS[number];
export const AGENT_MODE_OPTIONS = ['auto', 'reinvent', 'analyze', 'create'] as const;
export type AgentMode = typeof AGENT_MODE_OPTIONS[number];
export const ACTIVITY_TYPE_OPTIONS = ['task_completed', 'task_assigned', 'project_created'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];
export interface Pagination {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface Task {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string;
  step_name: string;
  task_type: TaskType;
  is_completed: boolean;
  assigned_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface TaskListResponse {
  items: Task[];
  pagination: Pagination;
}
export interface TaskCompleteRequest {
  is_completed: boolean;
}
export interface TaskGroupedByProject {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: Task[];
}
export interface TaskGroupedByClient {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: TaskGroupedByProject[];
}
export interface TaskGroupedResponse {
  items: TaskGroupedByClient[];
  total_tasks: number;
  total_clients: number;
}
export interface Client {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
}
export interface ClientListResponse {
  items: Client[];
  pagination: Pagination;
}
export interface Project {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name: string;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}
export interface ProjectCreate {
  name: string;
  description: string | null;
  client_id: string;
}
export interface ProjectUpdate {
  name?: string;
  description?: string | null;
}
export interface ProjectListResponse {
  items: Project[];
  pagination: Pagination;
}
export interface MarketplaceItem {
  id: string;
  name: string;
  description: string;
  category: MarketplaceCategory;
  icon_url: string | null;
  popularity_score: number;
  is_favorited: boolean;
  created_at: string;
  updated_at: string;
}
export interface MarketplaceListResponse {
  items: MarketplaceItem[];
  pagination: Pagination;
}
export interface Favorite {
  id: string;
  item_type: FavoriteItemType;
  item_id: string;
  item_name: string;
  item_description: string | null;
  created_at: string;
}
export interface FavoriteCreate {
  item_type: FavoriteItemType;
  item_id: string;
}
export interface FavoriteListResponse {
  items: Favorite[];
  pagination: Pagination;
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
export interface ChatCreate {
  title?: string;
  project_id?: string | null;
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
  project_id: string | null;
  project_name: string | null;
  is_archived: boolean;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
}
export interface ChatMessageCreate {
  content: string;
  agent_mode?: AgentMode;
}
export interface ChatMessageResponse {
  user_message: ChatMessage;
  assistant_message: ChatMessage;
}
export interface ChatListResponse {
  items: Chat[];
  pagination: Pagination;
}
export interface DashboardStats {
  pending_tasks_count: number;
  completed_tasks_today: number;
  active_projects_count: number;
  tasks_by_type: {
    review: number;
    approval: number;
    input_required: number;
  };
  recent_activity: Array<{
    type: ActivityType;
    description: string;
    timestamp: string;
  }>;
}
export interface FilterOptionClient {
  id: string;
  name: string;
}
export interface FilterOptionProject {
  id: string;
  name: string;
  client_id: string;
}
export interface FilterOptions {
  clients: FilterOptionClient[];
  projects: FilterOptionProject[];
  task_types: TaskType[];
}
export interface TaskListParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: string[];
  is_completed?: boolean;
  view?: 'flat' | 'grouped';
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TaskGroupedParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: string[];
  is_completed?: boolean;
  clients_per_page?: number;
}