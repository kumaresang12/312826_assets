export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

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
  created_at: string;
  updated_at: string;
}

export interface TaskListResponse {
  items: TaskResponse[];
  pagination: PaginationMeta;
}

export interface TaskStatusUpdate {
  status: TaskStatus;
}

export interface ClientResponse {
  id: string;
  name: string;
  created_at: string;
}

export interface ClientListResponse {
  items: ClientResponse[];
}

export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name: string;
  archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
}

export interface ProjectCreate {
  name: string;
  description?: string | null;
  client_id: string;
}

export interface ProjectUpdate {
  name?: string;
  description?: string | null;
}

export const AGENT_CATEGORY_OPTIONS = ['Research', 'Data Analysis', 'Support', 'Creative', 'Custom'] as const;
export type AgentCategory = typeof AGENT_CATEGORY_OPTIONS[number];

export const AGENT_STATUS_OPTIONS = ['draft', 'published', 'archived'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];

export const INSTRUCTION_TEMPLATE_OPTIONS = ['News Digest', 'Data Analyst', 'Support Agent', 'Researcher', 'Custom'] as const;
export type InstructionTemplate = typeof INSTRUCTION_TEMPLATE_OPTIONS[number];

export interface AgentResponse {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  instructions: string | null;
  instruction_template: InstructionTemplate | null;
  model_id: string | null;
  model_name: string | null;
  prompt_examples: string[];
  category: AgentCategory;
  status: AgentStatus;
  completion_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface AgentListResponse {
  items: AgentResponse[];
  pagination: PaginationMeta;
}

export interface AgentCreate {
  name: string;
  description?: string | null;
  icon?: string | null;
  category?: AgentCategory;
}

export interface AgentUpdate {
  name?: string;
  description?: string | null;
  icon?: string | null;
  instructions?: string | null;
  instruction_template?: InstructionTemplate | null;
  model_id?: string | null;
  prompt_examples?: string[];
  category?: AgentCategory;
}

export interface AgentPreviewRequest {
  message: string;
}

export interface AgentPreviewResponse {
  response: string;
  response_time_ms: number;
}

export const FILE_TYPE_OPTIONS = ['pdf', 'docx', 'csv', 'txt'] as const;
export type FileType = typeof FILE_TYPE_OPTIONS[number];

export interface KnowledgeFileResponse {
  id: string;
  agent_id: string;
  filename: string;
  file_type: FileType;
  file_size_bytes: number;
  uploaded_at: string;
}

export interface KnowledgeFileListResponse {
  items: KnowledgeFileResponse[];
}

export interface ModelResponse {
  id: string;
  name: string;
  description: string;
  is_recommended: boolean;
}

export interface ModelListResponse {
  items: ModelResponse[];
}

export interface ChatResponse {
  id: string;
  title: string;
  project_id: string | null;
  agent_id: string | null;
  archived: boolean;
  last_message_at: string | null;
  created_at: string;
}

export const CHAT_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatRole = typeof CHAT_ROLE_OPTIONS[number];

export interface ChatMessageResponse {
  id: string;
  chat_id: string;
  role: ChatRole;
  content: string;
  response_time_ms: number | null;
  created_at: string;
}

export interface ChatDetailResponse {
  id: string;
  title: string;
  project_id: string | null;
  agent_id: string | null;
  archived: boolean;
  messages: ChatMessageResponse[];
  created_at: string;
}

export interface ChatListResponse {
  items: ChatResponse[];
  pagination: PaginationMeta;
}

export interface ChatCreate {
  title?: string;
  project_id?: string | null;
  agent_id?: string | null;
  initial_message?: string | null;
}

export interface ChatMessageCreate {
  content: string;
}

export const ENTITY_TYPE_OPTIONS = ['agent', 'project', 'chat'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];

export interface FavoriteResponse {
  id: string;
  entity_type: EntityType;
  entity_id: string;
  entity_name: string;
  created_at: string;
}

export interface FavoriteListResponse {
  items: FavoriteResponse[];
  pagination: PaginationMeta;
}

export interface FavoriteCreate {
  entity_type: EntityType;
  entity_id: string;
}

export const NOTIFICATION_TYPE_OPTIONS = ['info', 'success', 'warning', 'error'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];

export interface NotificationResponse {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  is_read: boolean;
  created_at: string;
}

export interface NotificationListResponse {
  items: NotificationResponse[];
  pagination: PaginationMeta;
  unread_count: number;
}

export interface DashboardStatsResponse {
  total_agents: number;
  published_agents: number;
  total_projects: number;
  pending_tasks: number;
  recent_chats_count: number;
}

export interface ConnectorResponse {
  id: string;
  name: string;
  description: string;
  icon: string;
  is_available: boolean;
}

export interface ConnectorListResponse {
  items: ConnectorResponse[];
}

export interface UserProfileResponse {
  id: string;
  name: string;
  email: string;
  title: string;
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

export interface ProjectListParams {
  search?: string;
  client_id?: string;
  page?: number;
  page_size?: number;
}

export interface AgentListParams {
  search?: string;
  category?: AgentCategory;
  status?: AgentStatus;
  sort_by?: 'name' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ChatListParams {
  project_id?: string;
  page?: number;
  page_size?: number;
}

export interface FavoriteListParams {
  entity_type?: EntityType;
  page?: number;
  page_size?: number;
}

export interface NotificationListParams {
  unread_only?: boolean;
  page?: number;
  page_size?: number;
}