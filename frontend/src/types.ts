export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface UserSummary {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
  role: string | null;
}
export interface UserResponse {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
  role: string;
  created_at: string;
}
export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['pending', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export interface TaskResponse {
  id: string;
  title: string;
  description: string | null;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
  step_name: string;
  task_type: TaskType;
  priority: Priority;
  status: TaskStatus;
  due_date: string | null;
  created_by: string;
  completed_at: string | null;
  assignees: UserSummary[];
  created_at: string;
  updated_at: string;
}
export interface TaskCreateRequest {
  title: string;
  description?: string;
  project_id: string;
  step_name: string;
  task_type: TaskType;
  priority?: Priority;
  due_date?: string;
  assignee_ids?: string[];
}
export interface TaskUpdateRequest {
  title?: string;
  description?: string;
  step_name?: string;
  task_type?: TaskType;
  priority?: Priority;
  due_date?: string;
  status?: TaskStatus;
}
export interface GroupedProject {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: TaskResponse[];
}
export interface GroupedClient {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: GroupedProject[];
}
export interface GroupedTasksResponse {
  clients: GroupedClient[];
}
export interface TaskListResponse {
  items: TaskResponse[];
  pagination: PaginationMeta;
  grouped: GroupedTasksResponse | null;
}
export interface TaskListParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: string[];
  status?: string;
  view?: 'flat' | 'grouped';
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ClientResponse {
  id: string;
  name: string;
  description: string | null;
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
}
export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name: string;
  owner_id: string;
  task_count: number;
  member_count: number;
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
}
export interface ProjectUpdateRequest {
  name?: string;
  description?: string;
}
export interface UserListResponse {
  items: UserSummary[];
  pagination: PaginationMeta;
}
export interface DashboardStatsResponse {
  pending_tasks: number;
  completed_tasks_today: number;
  total_projects: number;
  tasks_by_type: {
    Review: number;
    Approval: number;
    'Input Required': number;
  };
  recent_activity: Array<{
    type: string;
    description: string;
    timestamp: string;
  }>;
}
export const MARKETPLACE_CATEGORY_OPTIONS = ['ai_starter', 'template', 'tool', 'integration'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export interface MarketplaceItemResponse {
  id: string;
  name: string;
  description: string;
  category: MarketplaceCategory;
  icon_url: string | null;
  is_featured: boolean;
  usage_count: number;
  created_at: string;
}
export interface MarketplaceListResponse {
  items: MarketplaceItemResponse[];
  pagination: PaginationMeta;
}
export const FAVORITE_TYPE_OPTIONS = ['project', 'chat', 'marketplace_item'] as const;
export type FavoriteType = typeof FAVORITE_TYPE_OPTIONS[number];
export interface FavoriteResponse {
  id: string;
  item_type: FavoriteType;
  item_id: string;
  item_name: string;
  created_at: string;
}
export interface FavoriteListResponse {
  items: FavoriteResponse[];
  pagination: PaginationMeta;
}
export interface FavoriteCreateRequest {
  item_type: FavoriteType;
  item_id: string;
}
export interface ChatResponse {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  archived: boolean;
  message_count: number;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ChatListResponse {
  items: ChatResponse[];
  pagination: PaginationMeta;
}
export interface ChatCreateRequest {
  title?: string;
  project_id?: string | null;
  initial_message?: string;
}
export const MESSAGE_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type MessageRole = typeof MESSAGE_ROLE_OPTIONS[number];
export interface ChatMessageItem {
  id: string;
  role: MessageRole;
  content: string;
  created_at: string;
}
export interface ChatDetailResponse {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  archived: boolean;
  messages: ChatMessageItem[];
  created_at: string;
}
export const AGENT_TYPE_OPTIONS = ['auto', 'reinvent', 'analyze', 'create'] as const;
export type AgentType = typeof AGENT_TYPE_OPTIONS[number];
export interface ChatMessageRequest {
  content: string;
  agent_type?: AgentType;
}
export interface ChatMessageResponse {
  user_message: ChatMessageItem;
  assistant_message: ChatMessageItem;
}
export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'task_completed', 'mention', 'project_update', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export interface NotificationResponse {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  link_url: string | null;
  created_at: string;
}
export interface NotificationListResponse {
  items: NotificationResponse[];
  unread_count: number;
  pagination: PaginationMeta;
}
export interface BulkAssignRequest {
  task_ids: string[];
  user_ids: string[];
}
export interface BulkAssignResponse {
  assigned_count: number;
  tasks: TaskResponse[];
}
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}