export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export const NOTIFICATION_TYPE_OPTIONS = ['info', 'warning', 'success', 'error'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];

export interface NotificationResponse {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  is_read: boolean;
  link: string | null;
  created_at: string;
}

export interface NotificationListResponse {
  items: NotificationResponse[];
  pagination: PaginationMeta;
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

export interface ClientResponse {
  id: string;
  name: string;
  created_at: string;
}

export interface ClientListResponse {
  items: ClientResponse[];
}

export const PROJECT_STATUS_OPTIONS = ['active', 'archived', 'completed'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  client_id: string | null;
  client_name: string | null;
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
  client_id?: string;
}

export interface ProjectUpdateRequest {
  name?: string;
  description?: string;
  client_id?: string;
  status?: ProjectStatus;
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

export interface ChatResponse {
  id: string;
  title: string;
  project_id: string | null;
  agent_id: string | null;
  last_message_preview: string | null;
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
  agent_id?: string;
  initial_message?: string;
}

export const MESSAGE_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type MessageRole = typeof MESSAGE_ROLE_OPTIONS[number];

export const MESSAGE_FEEDBACK_OPTIONS = ['positive', 'negative'] as const;
export type MessageFeedback = typeof MESSAGE_FEEDBACK_OPTIONS[number];

export interface MessageResponse {
  id: string;
  chat_id: string;
  role: MessageRole;
  content: string;
  feedback: MessageFeedback | null;
  response_time_ms: number | null;
  created_at: string;
}

export interface ChatDetailResponse {
  id: string;
  title: string;
  project_id: string | null;
  agent_id: string | null;
  messages: MessageResponse[];
  created_at: string;
  updated_at: string;
}

export interface MessageCreateRequest {
  content: string;
}

export interface MessageFeedbackRequest {
  feedback: MessageFeedback;
}

export interface ChatListParams {
  project_id?: string;
  page?: number;
  page_size?: number;
}

export const AGENT_STATUS_OPTIONS = ['draft', 'published', 'archived'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];

export const AGENT_CATEGORY_OPTIONS = ['Research', 'Data Analysis', 'Support', 'Creative', 'Custom'] as const;
export type AgentCategory = typeof AGENT_CATEGORY_OPTIONS[number];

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
  status: AgentStatus;
  category: AgentCategory | null;
  usage_count: number;
  current_step: number;
  created_by_id: string;
  created_at: string;
  updated_at: string;
}

export interface AgentListResponse {
  items: AgentResponse[];
  pagination: PaginationMeta;
}

export interface AgentCreateRequest {
  name: string;
  description?: string;
  icon?: string;
  category?: AgentCategory;
}

export interface AgentUpdateRequest {
  name?: string;
  description?: string;
  icon?: string;
  instructions?: string;
  instruction_template?: InstructionTemplate;
  model_id?: string;
  prompt_examples?: string[];
  category?: AgentCategory;
  current_step?: number;
}

export interface AgentListParams {
  search?: string;
  category?: AgentCategory;
  status?: AgentStatus;
  created_by_me?: boolean;
  sort_by?: 'name' | 'created_at' | 'usage_count';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface AgentPreviewRequest {
  message: string;
}

export interface AgentPreviewResponse {
  user_message: string;
  assistant_response: string;
  response_time_ms: number;
}

export const KNOWLEDGE_FILE_TYPE_OPTIONS = ['PDF', 'DOCX', 'CSV', 'TXT'] as const;
export type KnowledgeFileType = typeof KNOWLEDGE_FILE_TYPE_OPTIONS[number];

export const KNOWLEDGE_FILE_STATUS_OPTIONS = ['processing', 'ready', 'failed'] as const;
export type KnowledgeFileStatus = typeof KNOWLEDGE_FILE_STATUS_OPTIONS[number];

export interface KnowledgeFileResponse {
  id: string;
  agent_id: string;
  filename: string;
  file_type: KnowledgeFileType;
  file_size_bytes: number;
  status: KnowledgeFileStatus;
  created_at: string;
}

export interface KnowledgeFileListResponse {
  items: KnowledgeFileResponse[];
}

export interface InstructionGenerateRequest {
  template: InstructionTemplate;
  agent_name?: string;
  agent_description?: string;
}

export interface InstructionImproveRequest {
  current_instructions: string;
}

export interface InstructionGenerateResponse {
  instructions: string;
}

export interface ModelResponse {
  id: string;
  name: string;
  description: string;
  is_recommended: boolean;
  capabilities: string[];
}

export interface ModelListResponse {
  items: ModelResponse[];
}

export interface ModelRecommendRequest {
  instructions: string;
}

export interface ModelRecommendResponse {
  recommended_model_id: string;
  reason: string;
}

export const FAVORITE_ITEM_TYPE_OPTIONS = ['agent', 'project', 'chat'] as const;
export type FavoriteItemType = typeof FAVORITE_ITEM_TYPE_OPTIONS[number];

export interface FavoriteResponse {
  id: string;
  item_type: FavoriteItemType;
  item_id: string;
  item_name: string;
  item_description: string | null;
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

export interface FavoriteListParams {
  type?: FavoriteItemType;
  page?: number;
  page_size?: number;
}

export interface DashboardStatsResponse {
  total_projects: number;
  active_projects: number;
  pending_tasks: number;
  completed_tasks_today: number;
  total_agents: number;
  published_agents: number;
  total_chats: number;
  chats_today: number;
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
  role: string;
  avatar_url: string | null;
}

export const ARCHIVE_ITEM_TYPE_OPTIONS = ['project', 'chat', 'agent'] as const;
export type ArchiveItemType = typeof ARCHIVE_ITEM_TYPE_OPTIONS[number];

export interface ArchiveResponse {
  id: string;
  item_type: ArchiveItemType;
  item_id: string;
  item_name: string;
  archived_at: string;
}

export interface ArchiveListResponse {
  items: ArchiveResponse[];
  pagination: PaginationMeta;
}

export interface ArchiveListParams {
  type?: ArchiveItemType;
  page?: number;
  page_size?: number;
}