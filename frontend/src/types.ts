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
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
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

export const PROJECT_STATUS_OPTIONS = ['Active', 'Completed', 'On Hold', 'Archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name: string;
  status: ProjectStatus;
  created_at: string;
  updated_at: string;
}

export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
}

export interface ProjectCreateRequest {
  name: string;
  description?: string | null;
  client_id: string;
}

export interface ProjectUpdateRequest {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
}

export const AGENT_CATEGORY_OPTIONS = ['Reinvention', 'Analytics', 'Automation', 'Research', 'Custom'] as const;
export type AgentCategory = typeof AGENT_CATEGORY_OPTIONS[number];

export const AGENT_STATUS_OPTIONS = ['Draft', 'Published', 'Archived'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];

export const AGENT_VISIBILITY_OPTIONS = ['Private', 'Team', 'Organization', 'Public'] as const;
export type AgentVisibility = typeof AGENT_VISIBILITY_OPTIONS[number];

export interface FileResponse {
  id: string;
  filename: string;
  size: number;
  mime_type: string;
  url: string;
  purpose: 'knowledge' | 'attachment' | 'avatar';
  created_at: string;
}

export const CONNECTOR_CATEGORY_OPTIONS = ['Database', 'API', 'File Storage', 'Analytics', 'Communication'] as const;
export type ConnectorCategory = typeof CONNECTOR_CATEGORY_OPTIONS[number];

export interface ConnectorResponse {
  id: string;
  name: string;
  description: string | null;
  category: ConnectorCategory;
  icon_url: string | null;
  is_enabled: boolean;
}

export interface ConnectorListResponse {
  items: ConnectorResponse[];
}

export interface AgentResponse {
  id: string;
  name: string;
  description: string | null;
  avatar_url: string | null;
  category: AgentCategory;
  status: AgentStatus;
  instructions: string | null;
  model_id: string | null;
  model_name: string | null;
  temperature: number | null;
  max_tokens: number | null;
  knowledge_files: FileResponse[] | null;
  connectors: ConnectorResponse[] | null;
  visibility: AgentVisibility | null;
  rating: number | null;
  usage_count: number;
  created_by_id: string;
  created_by_name: string;
  created_at: string;
  updated_at: string;
  published_at: string | null;
}

export interface AgentListResponse {
  items: AgentResponse[];
  pagination: PaginationMeta;
}

export interface AgentCreateRequest {
  name: string;
  description?: string | null;
  avatar_url?: string | null;
  category: AgentCategory;
  instructions?: string | null;
  model_id?: string | null;
  temperature?: number | null;
  max_tokens?: number | null;
  knowledge_file_ids?: string[] | null;
  connector_ids?: string[] | null;
}

export interface AgentUpdateRequest {
  name?: string;
  description?: string | null;
  avatar_url?: string | null;
  category?: AgentCategory;
  instructions?: string | null;
  model_id?: string | null;
  temperature?: number | null;
  max_tokens?: number | null;
  knowledge_file_ids?: string[] | null;
  connector_ids?: string[] | null;
}

export interface AgentPublishRequest {
  visibility: AgentVisibility;
}

export interface AgentPreviewRequest {
  message: string;
}

export interface AgentPreviewResponse {
  response: string;
  tokens_used?: number;
}

export const MESSAGE_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type MessageRole = typeof MESSAGE_ROLE_OPTIONS[number];

export interface MessageResponse {
  id: string;
  role: MessageRole;
  content: string;
  attachments: FileResponse[] | null;
  created_at: string;
}

export interface ChatResponse {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  agent_id: string | null;
  agent_name: string | null;
  is_archived: boolean;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatListResponse {
  items: ChatResponse[];
  pagination: PaginationMeta;
}

export interface ChatDetailResponse {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  agent_id: string | null;
  agent_name: string | null;
  is_archived: boolean;
  messages: MessageResponse[];
  created_at: string;
}

export interface ChatCreateRequest {
  title?: string | null;
  project_id?: string | null;
  agent_id?: string | null;
  initial_message?: string | null;
}

export interface ChatUpdateRequest {
  title?: string;
  is_archived?: boolean;
}

export interface ChatMessageRequest {
  content: string;
  attachment_ids?: string[] | null;
}

export interface ChatMessageResponse {
  user_message: MessageResponse;
  assistant_message: MessageResponse;
}

export const FAVORITE_ITEM_TYPE_OPTIONS = ['agent', 'project', 'chat'] as const;
export type FavoriteItemType = typeof FAVORITE_ITEM_TYPE_OPTIONS[number];

export interface FavoriteResponse {
  id: string;
  item_type: FavoriteItemType;
  item_id: string;
  item_name: string;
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

export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'task_completed', 'project_update', 'agent_published', 'mention', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];

export interface NotificationResponse {
  id: string;
  type: NotificationType;
  title: string;
  message: string | null;
  is_read: boolean;
  action_url: string | null;
  created_at: string;
}

export interface NotificationListResponse {
  items: NotificationResponse[];
  pagination: PaginationMeta;
  unread_count: number;
}

export const ACTIVITY_TYPE_OPTIONS = ['task', 'project', 'agent', 'chat'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];

export interface ActivityResponse {
  id: string;
  type: ActivityType;
  description: string;
  item_id: string | null;
  created_at: string;
}

export interface DashboardStatsResponse {
  pending_tasks: number;
  active_projects: number;
  published_agents: number;
  total_chats: number;
  recent_activity?: ActivityResponse[];
}

export interface ModelResponse {
  id: string;
  name: string;
  provider: string;
  description: string | null;
  max_tokens: number;
  supports_vision: boolean;
  supports_function_calling: boolean;
}

export interface ModelListResponse {
  items: ModelResponse[];
}

export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url: string | null;
  created_at: string;
}

export interface TaskListParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: TaskType;
  status?: TaskStatus;
  sort_by?: 'project_name' | 'client_name' | 'step_name' | 'task_type' | 'assigned_at';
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
  sort_by?: 'name' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface AgentListParams {
  search?: string;
  category?: AgentCategory;
  status?: AgentStatus;
  sort_by?: 'name' | 'created_at' | 'rating' | 'usage_count';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ChatListParams {
  project_id?: string;
  archived?: boolean;
  page?: number;
  page_size?: number;
}

export interface FavoriteListParams {
  item_type?: FavoriteItemType;
  page?: number;
  page_size?: number;
}

export interface NotificationListParams {
  unread_only?: boolean;
  page?: number;
  page_size?: number;
}

export interface ConnectorListParams {
  category?: ConnectorCategory;
}