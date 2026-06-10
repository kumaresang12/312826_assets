export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export interface TaskResponse {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_name: string;
  task_type: TaskType;
  is_completed: boolean;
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
  is_completed: boolean;
}
export interface TaskListParams {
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
export interface GroupedTaskItem {
  id: string;
  step_name: string;
  task_type: TaskType;
  is_completed: boolean;
}
export interface GroupedProject {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: GroupedTaskItem[];
}
export interface GroupedClient {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: GroupedProject[];
}
export interface GroupedTaskListResponse {
  clients: GroupedClient[];
  total_tasks: number;
  total_clients: number;
}
export const PROJECT_STATUS_OPTIONS = ['Active', 'On Hold', 'Completed', 'Archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export interface ClientResponse {
  id: string;
  name: string;
  description: string | null;
  industry: string | null;
  contact_email: string | null;
  project_count: number;
  created_at: string;
  updated_at: string;
}
export interface ClientCreateRequest {
  name: string;
  description?: string;
  industry?: string;
  contact_email?: string;
}
export interface ClientUpdateRequest {
  name?: string;
  description?: string;
  industry?: string;
  contact_email?: string;
}
export interface ClientListResponse {
  items: ClientResponse[];
  pagination: PaginationMeta;
}
export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name: string;
  status: ProjectStatus;
  start_date: string | null;
  end_date: string | null;
  task_count: number;
  created_at: string;
  updated_at: string;
}
export interface ProjectCreateRequest {
  name: string;
  description?: string;
  client_id: string;
  status?: ProjectStatus;
  start_date?: string;
  end_date?: string;
}
export interface ProjectUpdateRequest {
  name?: string;
  description?: string;
  status?: ProjectStatus;
  start_date?: string;
  end_date?: string;
}
export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
}
export const MARKETPLACE_CATEGORY_OPTIONS = ['AI Tools', 'Templates', 'Accelerators', 'Integrations', 'Analytics'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export interface MarketplaceItemResponse {
  id: string;
  name: string;
  category: MarketplaceCategory;
  description: string;
  long_description: string | null;
  icon_url: string | null;
  popularity: number;
  is_featured: boolean;
  tags: string[];
  created_at: string;
  updated_at: string;
}
export interface MarketplaceItemListResponse {
  items: MarketplaceItemResponse[];
  pagination: PaginationMeta;
}
export const FAVORITE_ENTITY_TYPE_OPTIONS = ['project', 'marketplace_item', 'chat'] as const;
export type FavoriteEntityType = typeof FAVORITE_ENTITY_TYPE_OPTIONS[number];
export interface FavoriteResponse {
  id: string;
  entity_type: FavoriteEntityType;
  entity_id: string;
  entity_name: string;
  created_at: string;
}
export interface FavoriteCreateRequest {
  entity_type: FavoriteEntityType;
  entity_id: string;
}
export interface FavoriteListResponse {
  items: FavoriteResponse[];
  pagination: PaginationMeta;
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
  recent_completions?: number;
}
export const ACTIVITY_TYPE_OPTIONS = ['task_completed', 'task_assigned', 'project_created', 'chat_started'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];
export interface ActivityItem {
  id: string;
  activity_type: ActivityType;
  description: string;
  entity_type: string | null;
  entity_id: string | null;
  timestamp: string;
}
export interface RecentActivityResponse {
  items: ActivityItem[];
}
export interface ChatResponse {
  id: string;
  title: string;
  project_id: string | null;
  is_archived: boolean;
  message_count: number;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}
export const CHAT_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatRole = typeof CHAT_ROLE_OPTIONS[number];
export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  created_at: string;
}
export interface ChatDetailResponse {
  id: string;
  title: string;
  project_id: string | null;
  is_archived: boolean;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
}
export interface ChatCreateRequest {
  title?: string;
  project_id?: string;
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
export interface ChatListResponse {
  items: ChatResponse[];
  pagination: PaginationMeta;
}
export interface FilterOption {
  id: string;
  name: string;
}
export interface FilterOptionsResponse {
  clients: FilterOption[];
  projects: FilterOption[];
  task_types: TaskType[];
}