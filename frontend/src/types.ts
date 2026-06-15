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
export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'on_hold', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const MARKETPLACE_CATEGORY_OPTIONS = ['ai_starter', 'template', 'tool', 'integration'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export const FAVORITE_ENTITY_TYPE_OPTIONS = ['project', 'marketplace_item', 'chat'] as const;
export type FavoriteEntityType = typeof FAVORITE_ENTITY_TYPE_OPTIONS[number];
export const ACTIVITY_TYPE_OPTIONS = ['task_assigned', 'task_completed', 'project_created', 'chat_message'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];
export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'task_completed', 'project_update', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export const CHAT_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatRole = typeof CHAT_ROLE_OPTIONS[number];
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
  items: WorklistTask[];
  pagination: PaginationMeta;
}
export interface UpdateTaskStatusRequest {
  status: TaskStatus;
}
export interface GroupedTask {
  id: string;
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
}
export interface GroupedProject {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: GroupedTask[];
}
export interface GroupedClient {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: GroupedProject[];
}
export interface GroupedWorklistResponse {
  clients: GroupedClient[];
  total_tasks: number;
  total_clients: number;
  pagination: PaginationMeta;
}
export interface FilterOption {
  id: string;
  name: string;
  count: number;
}
export interface TaskTypeFilterOption {
  value: TaskType;
  count: number;
}
export interface WorklistFiltersResponse {
  clients: FilterOption[];
  projects: FilterOption[];
  task_types: TaskTypeFilterOption[];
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
export interface ClientResponse {
  id: string;
  name: string;
  description: string | null;
  industry: string | null;
  is_active: boolean;
  project_count: number;
  created_at: string;
  updated_at: string;
}
export interface ClientListResponse {
  items: ClientResponse[];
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
  client_id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
  updated_at: string;
}
export interface ProjectResponse {
  id: string;
  client_id: string;
  client_name: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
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
export interface CreateProjectRequest {
  client_id: string;
  name: string;
  description?: string;
  status?: ProjectStatus;
  start_date?: string;
  end_date?: string;
}
export interface UpdateProjectRequest {
  name?: string;
  description?: string;
  status?: ProjectStatus;
  start_date?: string;
  end_date?: string;
}
export interface DashboardStatsResponse {
  pending_tasks: number;
  completed_tasks_today: number;
  total_projects: number;
  active_projects: number;
  tasks_by_type: {
    review: number;
    approval: number;
    input_required: number;
  };
  tasks_by_client: Array<{
    client_name: string;
    count: number;
  }>;
}
export interface ActivityItem {
  id: string;
  activity_type: ActivityType;
  description: string;
  entity_type: 'task' | 'project' | 'chat';
  entity_id: string;
  created_at: string;
}
export interface RecentActivityResponse {
  items: ActivityItem[];
}
export interface MarketplaceItem {
  id: string;
  name: string;
  description: string;
  category: MarketplaceCategory;
  icon_url: string | null;
  is_featured: boolean;
  usage_count: number;
  created_at: string;
}
export interface MarketplaceItemResponse {
  id: string;
  name: string;
  description: string;
  long_description: string | null;
  category: MarketplaceCategory;
  icon_url: string | null;
  is_featured: boolean;
  usage_count: number;
  instructions: string | null;
  created_at: string;
}
export interface MarketplaceItemListResponse {
  items: MarketplaceItem[];
  pagination: PaginationMeta;
}
export interface Favorite {
  id: string;
  entity_type: FavoriteEntityType;
  entity_id: string;
  entity_name: string;
  created_at: string;
}
export interface FavoriteResponse {
  id: string;
  entity_type: FavoriteEntityType;
  entity_id: string;
  entity_name: string;
  created_at: string;
}
export interface FavoriteListResponse {
  items: Favorite[];
  pagination: PaginationMeta;
}
export interface AddFavoriteRequest {
  entity_type: FavoriteEntityType;
  entity_id: string;
}
export interface Chat {
  id: string;
  title: string;
  project_id: string | null;
  is_archived: boolean;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ChatResponse {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  is_archived: boolean;
  message_count: number;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ChatListResponse {
  items: ChatResponse[];
  pagination: PaginationMeta;
}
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
  project_name: string | null;
  is_archived: boolean;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
}
export interface CreateChatRequest {
  title?: string;
  project_id?: string;
  initial_message?: string;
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
export interface UserProfileResponse {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url: string | null;
  created_at: string;
}
export interface Notification {
  id: string;
  title: string;
  message: string;
  notification_type: NotificationType;
  is_read: boolean;
  entity_type: string | null;
  entity_id: string | null;
  created_at: string;
}
export interface NotificationResponse {
  id: string;
  title: string;
  message: string;
  notification_type: NotificationType;
  is_read: boolean;
  entity_type: string | null;
  entity_id: string | null;
  created_at: string;
}
export interface NotificationListResponse {
  items: Notification[];
  unread_count: number;
  pagination: PaginationMeta;
}
export interface WorklistTaskListParams {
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
export interface GroupedWorklistParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: TaskType[];
  clients_page?: number;
  clients_per_page?: number;
}