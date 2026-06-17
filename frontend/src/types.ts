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
  industry: string | null;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClientListResponse {
  items: ClientResponse[];
  pagination: PaginationMeta;
}

export interface ClientCreateRequest {
  name: string;
  industry?: string;
  description?: string;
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
  description?: string;
  client_id: string;
  status?: ProjectStatus;
}

export interface ProjectUpdateRequest {
  name?: string;
  description?: string;
  status?: ProjectStatus;
}

export const AGENT_CATEGORY_OPTIONS = ['Analysis', 'Automation', 'Research', 'Communication', 'Data Processing'] as const;
export type AgentCategory = typeof AGENT_CATEGORY_OPTIONS[number];

export const AGENT_STATUS_OPTIONS = ['Draft', 'Published', 'Archived'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];

export interface FileReference {
  id: string;
  filename: string;
}

export interface ConnectorReference {
  id: string;
  name: string;
}

export interface AgentResponse {
  id: string;
  name: string;
  description: string | null;
  category: AgentCategory;
  status: AgentStatus;
  avatar_url: string | null;
  instructions: string | null;
  model_id: string | null;
  model_name: string | null;
  temperature: number;
  max_tokens: number;
  knowledge_files: FileReference[];
  connectors: ConnectorReference[];
  rating: number | null;
  usage_count: number;
  created_by: string;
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
  description?: string;
  category: AgentCategory;
  avatar_url?: string;
  instructions?: string;
  model_id?: string;
  temperature?: number;
  max_tokens?: number;
  knowledge_file_ids?: string[];
  connector_ids?: string[];
}

export interface AgentUpdateRequest {
  name?: string;
  description?: string;
  category?: AgentCategory;
  avatar_url?: string;
  instructions?: string;
  model_id?: string;
  temperature?: number;
  max_tokens?: number;
  knowledge_file_ids?: string[];
  connector_ids?: string[];
}

export interface AgentPreviewRequest {
  message: string;
}

export interface AgentPreviewResponse {
  response: string;
  tokens_used?: number;
}

export interface ChatResponse {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  archived: boolean;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}

export const MESSAGE_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type MessageRole = typeof MESSAGE_ROLE_OPTIONS[number];

export interface MessageResponse {
  id: string;
  chat_id: string;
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
  messages: MessageResponse[];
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

export interface ChatUpdateRequest {
  title?: string;
  archived?: boolean;
}

export interface MessageCreateRequest {
  content: string;
}

export const FAVORITE_TYPE_OPTIONS = ['agent', 'project', 'chat'] as const;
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

export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'task_completed', 'agent_published', 'project_update', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];

export interface NotificationResponse {
  id: string;
  type: NotificationType;
  title: string;
  message: string | null;
  read: boolean;
  link: string | null;
  created_at: string;
}

export interface NotificationListResponse {
  items: NotificationResponse[];
  pagination: PaginationMeta;
  unread_count: number;
}

export const ACTIVITY_TYPE_OPTIONS = ['task', 'project', 'agent', 'chat'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];

export interface ActivityItem {
  type: ActivityType;
  description: string;
  timestamp: string;
}

export interface DashboardStatsResponse {
  pending_tasks: number;
  active_projects: number;
  published_agents: number;
  total_chats: number;
  recent_activity?: ActivityItem[];
}

export const CONNECTOR_TYPE_OPTIONS = ['Database', 'API', 'File', 'Cloud Storage'] as const;
export type ConnectorType = typeof CONNECTOR_TYPE_OPTIONS[number];

export interface ConnectorResponse {
  id: string;
  name: string;
  type: ConnectorType;
  description: string | null;
  icon_url: string | null;
}

export interface ConnectorListResponse {
  items: ConnectorResponse[];
  pagination: PaginationMeta;
}

export const MODEL_PROVIDER_OPTIONS = ['OpenAI', 'Anthropic', 'Google', 'Azure', 'Custom'] as const;
export type ModelProvider = typeof MODEL_PROVIDER_OPTIONS[number];

export interface ModelResponse {
  id: string;
  name: string;
  provider: ModelProvider;
  description: string | null;
  max_context_length: number;
  supports_vision: boolean;
  supports_function_calling: boolean;
}

export interface ModelListResponse {
  items: ModelResponse[];
}

export const FILE_PURPOSE_OPTIONS = ['knowledge', 'attachment', 'avatar'] as const;
export type FilePurpose = typeof FILE_PURPOSE_OPTIONS[number];

export interface FileResponse {
  id: string;
  filename: string;
  size: number;
  mime_type: string;
  purpose: FilePurpose;
  url: string;
  created_at: string;
}

export interface UserProfileResponse {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url: string | null;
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
  type?: FavoriteType;
  page?: number;
  page_size?: number;
}

export interface NotificationListParams {
  unread_only?: boolean;
  page?: number;
  page_size?: number;
}

export interface ConnectorListParams {
  type?: ConnectorType;
  page?: number;
  page_size?: number;
}