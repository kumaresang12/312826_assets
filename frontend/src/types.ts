export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export const TASK_TYPE_OPTIONS = ['Review', 'Approve', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['Mark as completed', 'Completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export interface TaskResponse {
  id: string;
  client_id?: string;
  client_name: string;
  project_id?: string;
  project_name: string;
  step_id?: string;
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
  assigned_at: string;
  completed_at?: string | null;
  created_at: string;
  updated_at: string;
}
export interface TaskListResponse {
  items: TaskResponse[];
  pagination: PaginationMeta;
}
export interface TaskStatusUpdateRequest {
  status: TaskStatus;
}
export interface ClientResponse {
  id: string;
  name: string;
  created_at: string;
}
export interface ClientListResponse {
  items: ClientResponse[];
  pagination: PaginationMeta;
}
export const PROJECT_STATUS_OPTIONS = ['Active', 'Completed', 'Archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export interface ProjectResponse {
  id: string;
  name: string;
  description?: string | null;
  client_id: string;
  client_name: string;
  status: ProjectStatus;
  task_count?: number;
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
  status?: ProjectStatus;
}
export interface ChatResponse {
  id: string;
  title: string;
  project_id?: string | null;
  project_name?: string | null;
  is_archived: boolean;
  message_count?: number;
  last_message_at?: string | null;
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
  initial_message?: string;
}
export const MESSAGE_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type MessageRole = typeof MESSAGE_ROLE_OPTIONS[number];
export interface FileResponse {
  id: string;
  filename: string;
  mime_type?: string;
  size_bytes: number;
  purpose?: 'chat' | 'knowledge' | 'attachment';
  url?: string;
  created_at: string;
}
export interface MessageResponse {
  id: string;
  role: MessageRole;
  content: string;
  attachments?: FileResponse[];
  created_at: string;
}
export interface ChatDetailResponse {
  id: string;
  title: string;
  project_id?: string | null;
  project_name?: string | null;
  is_archived: boolean;
  messages: MessageResponse[];
  created_at: string;
  updated_at: string;
}
export interface MessageCreateRequest {
  content: string;
  attachment_ids?: string[];
}
export const AGENT_CATEGORY_OPTIONS = ['Strategy', 'Technology', 'Operations', 'Finance', 'Marketing', 'HR'] as const;
export type AgentCategory = typeof AGENT_CATEGORY_OPTIONS[number];
export const AGENT_STATUS_OPTIONS = ['Draft', 'Published', 'Archived'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];
export interface AgentResponse {
  id: string;
  name: string;
  description?: string | null;
  icon_url?: string | null;
  category?: AgentCategory;
  status: AgentStatus;
  usage_count?: number;
  created_by_id?: string;
  created_by_name?: string;
  created_at: string;
  updated_at: string;
}
export interface AgentListResponse {
  items: AgentResponse[];
  pagination: PaginationMeta;
}
export const AGENT_VISIBILITY_OPTIONS = ['Private', 'Team', 'Organization', 'Public'] as const;
export type AgentVisibility = typeof AGENT_VISIBILITY_OPTIONS[number];
export interface ConnectorResponse {
  id: string;
  name: string;
  description?: string | null;
  category: 'Database' | 'API' | 'File' | 'Cloud';
  icon_url?: string | null;
  is_configured?: boolean;
}
export interface AgentDetailResponse {
  id: string;
  name: string;
  description?: string | null;
  icon_url?: string | null;
  category?: AgentCategory;
  status: AgentStatus;
  instructions?: string | null;
  system_prompt?: string | null;
  model_id?: string | null;
  model_name?: string | null;
  temperature?: number | null;
  max_tokens?: number | null;
  tools?: string[];
  connectors?: ConnectorResponse[];
  knowledge_files?: FileResponse[];
  visibility?: AgentVisibility;
  usage_count?: number;
  created_by_id?: string;
  created_by_name?: string;
  published_at?: string | null;
  created_at: string;
  updated_at: string;
}
export interface AgentCreateRequest {
  name: string;
  description?: string;
  icon_url?: string;
  category?: AgentCategory;
}
export interface AgentUpdateRequest {
  name?: string;
  description?: string;
  icon_url?: string;
  category?: AgentCategory;
}
export interface AgentInstructionsRequest {
  instructions?: string;
  system_prompt?: string;
}
export interface AgentIntelligenceRequest {
  model_id?: string;
  temperature?: number;
  max_tokens?: number;
  tools?: string[];
  connector_ids?: string[];
}
export interface AgentKnowledgeRequest {
  knowledge_file_ids?: string[];
}
export interface AgentPreviewRequest {
  prompt: string;
}
export interface AgentPreviewResponse {
  response: string;
  tokens_used?: number;
  latency_ms?: number;
}
export interface AgentPublishRequest {
  visibility: AgentVisibility;
}
export const FAVORITE_ITEM_TYPE_OPTIONS = ['agent', 'project', 'chat'] as const;
export type FavoriteItemType = typeof FAVORITE_ITEM_TYPE_OPTIONS[number];
export interface FavoriteResponse {
  id: string;
  item_type: FavoriteItemType;
  item_id: string;
  item_name?: string;
  created_at: string;
}
export interface FavoriteListResponse {
  items: FavoriteResponse[];
  pagination: PaginationMeta;
}
export interface FavoriteCreateRequest {
  item_type: FavoriteItemType;
  item_id: string;
}
export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'task_completed', 'project_update', 'agent_published', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export interface NotificationResponse {
  id: string;
  title: string;
  message: string;
  notification_type?: NotificationType;
  is_read: boolean;
  action_url?: string | null;
  created_at: string;
}
export interface NotificationListResponse {
  items: NotificationResponse[];
  pagination: PaginationMeta;
  unread_count: number;
}
export interface DashboardStatsResponse {
  pending_tasks: number;
  active_projects: number;
  published_agents: number;
  recent_chats: number;
  tasks_completed_today?: number;
  tasks_completed_week?: number;
}
export interface ConnectorListResponse {
  items: ConnectorResponse[];
}
export interface ModelResponse {
  id: string;
  name: string;
  provider: string;
  description?: string | null;
  max_tokens?: number;
  supports_vision?: boolean;
  supports_function_calling?: boolean;
}
export interface ModelListResponse {
  items: ModelResponse[];
}
export interface UserProfileResponse {
  id: string;
  name: string;
  email: string;
  title?: string | null;
  avatar_url?: string | null;
  created_at: string;
}
export interface TaskListParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: TaskType;
  status?: TaskStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ClientListParams {
  search?: string;
  page?: number;
  page_size?: number;
}
export interface ProjectListParams {
  search?: string;
  client_id?: string;
  status?: ProjectStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ChatListParams {
  search?: string;
  project_id?: string;
  is_archived?: boolean;
  page?: number;
  page_size?: number;
}
export interface AgentListParams {
  search?: string;
  category?: AgentCategory;
  status?: AgentStatus;
  created_by_me?: boolean;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface FavoriteListParams {
  item_type?: FavoriteItemType;
  page?: number;
  page_size?: number;
}
export interface NotificationListParams {
  is_read?: boolean;
  page?: number;
  page_size?: number;
}