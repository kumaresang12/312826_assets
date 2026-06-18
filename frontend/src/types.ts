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

export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name?: string;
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
  category: AgentCategory | null;
  instructions: string | null;
  instruction_template: InstructionTemplate | null;
  model: string;
  model_description: string | null;
  prompt_examples: string[] | null;
  status: AgentStatus;
  rating: number | null;
  usage_count: number;
  knowledge_files_count: number;
  created_at: string;
  updated_at: string;
}

export interface AgentListResponse {
  items: AgentResponse[];
  pagination: PaginationMeta;
}

export interface AgentCreateRequest {
  name: string;
  description?: string | null;
  icon?: string | null;
  category?: AgentCategory | null;
  instructions?: string | null;
  instruction_template?: InstructionTemplate | null;
  model?: string;
  prompt_examples?: string[] | null;
}

export interface AgentUpdateRequest {
  name?: string;
  description?: string | null;
  icon?: string | null;
  category?: AgentCategory | null;
  instructions?: string | null;
  instruction_template?: InstructionTemplate | null;
  model?: string;
  prompt_examples?: string[] | null;
  status?: AgentStatus;
}

export const FILE_TYPE_OPTIONS = ['PDF', 'DOCX', 'CSV', 'TXT'] as const;
export type FileType = typeof FILE_TYPE_OPTIONS[number];

export interface KnowledgeFileResponse {
  id: string;
  agent_id: string;
  filename: string;
  file_type: FileType;
  file_size: number;
  created_at: string;
}

export interface KnowledgeFileListResponse {
  items: KnowledgeFileResponse[];
}

export const CHAT_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatRole = typeof CHAT_ROLE_OPTIONS[number];

export interface ChatMessageRequest {
  message: string;
  chat_id?: string | null;
}

export interface ChatMessageResponse {
  id: string;
  chat_id?: string;
  role: ChatRole;
  content: string;
  response_time_ms: number | null;
  created_at: string;
}

export interface GenerateInstructionsRequest {
  template: InstructionTemplate;
  current_instructions?: string | null;
  action?: 'generate' | 'improve';
}

export interface GenerateInstructionsResponse {
  instructions: string;
}

export interface AIModelResponse {
  id: string;
  name: string;
  description: string;
  is_recommended?: boolean;
  capabilities?: string[];
}

export interface AIModelListResponse {
  items: AIModelResponse[];
}

export interface ChatResponse {
  id: string;
  title: string;
  project_id: string | null;
  agent_id: string | null;
  is_archived?: boolean;
  message_count?: number;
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
  agent_id: string | null;
  is_archived?: boolean;
  messages: ChatMessageResponse[];
  created_at: string;
  updated_at: string;
}

export interface ChatCreateRequest {
  title?: string | null;
  project_id?: string | null;
  agent_id?: string | null;
  initial_message?: string | null;
}

export const FAVORITE_TYPE_OPTIONS = ['agent', 'chat', 'project'] as const;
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

export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'agent_published', 'chat_message', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];

export interface NotificationResponse {
  id: string;
  type: NotificationType;
  title: string;
  message: string | null;
  is_read: boolean;
  link: string | null;
  created_at: string;
}

export interface NotificationListResponse {
  items: NotificationResponse[];
  pagination: PaginationMeta;
  unread_count: number;
}

export interface DashboardStatsResponse {
  total_agents: number;
  published_agents?: number;
  total_projects: number;
  active_projects?: number;
  pending_tasks: number;
  recent_chats: number;
}

export const CONNECTOR_TYPE_OPTIONS = ['database', 'api', 'file', 'cloud'] as const;
export type ConnectorType = typeof CONNECTOR_TYPE_OPTIONS[number];

export interface ConnectorResponse {
  id: string;
  name: string;
  type: ConnectorType;
  description: string | null;
  icon: string | null;
}

export interface ConnectorListResponse {
  items: ConnectorResponse[];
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
  page?: number;
  page_size?: number;
}

export interface AgentListParams {
  search?: string;
  category?: AgentCategory;
  status?: AgentStatus;
  model?: string;
  sort_by?: 'name' | 'created_at' | 'rating' | 'usage_count';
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
  type?: FavoriteType;
  page?: number;
  page_size?: number;
}

export interface NotificationListParams {
  unread_only?: boolean;
  page?: number;
  page_size?: number;
}