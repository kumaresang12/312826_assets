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
}
export const PROJECT_STATUS_OPTIONS = ['Active', 'Completed', 'On Hold', 'Archived'] as const;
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
export const AGENT_STATUS_OPTIONS = ['Draft', 'Published', 'Archived'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];
export const AI_MODEL_OPTIONS = ['GPT-5.4', 'GPT-5.3', 'GPT-40', 'Claude Sonnet'] as const;
export type AIModel = typeof AI_MODEL_OPTIONS[number];
export const INSTRUCTION_TEMPLATE_OPTIONS = ['News Digest', 'Data Analyst', 'Support Agent', 'Researcher', 'Custom'] as const;
export type InstructionTemplate = typeof INSTRUCTION_TEMPLATE_OPTIONS[number];
export interface AgentResponse {
  id: string;
  name: string;
  description?: string | null;
  icon?: string | null;
  category?: AgentCategory;
  instructions?: string | null;
  instruction_template?: InstructionTemplate | null;
  model: AIModel;
  prompt_examples?: string[];
  status: AgentStatus;
  usage_count: number;
  knowledge_file_count: number;
  created_by_id: string;
  created_by_name: string;
  published_at?: string | null;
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
  category?: AgentCategory;
  instructions?: string | null;
  instruction_template?: InstructionTemplate | null;
  model: AIModel;
  prompt_examples?: string[];
}
export interface AgentUpdateRequest {
  name?: string;
  description?: string | null;
  icon?: string | null;
  category?: AgentCategory;
  instructions?: string | null;
  instruction_template?: InstructionTemplate | null;
  model?: AIModel;
  prompt_examples?: string[];
}
export interface AgentPreviewRequest {
  message: string;
}
export interface AgentPreviewResponse {
  response: string;
  response_time_ms: number;
}
export const KNOWLEDGE_FILE_TYPE_OPTIONS = ['PDF', 'DOCX', 'CSV', 'TXT'] as const;
export type KnowledgeFileType = typeof KNOWLEDGE_FILE_TYPE_OPTIONS[number];
export const KNOWLEDGE_FILE_STATUS_OPTIONS = ['Processing', 'Ready', 'Failed'] as const;
export type KnowledgeFileStatus = typeof KNOWLEDGE_FILE_STATUS_OPTIONS[number];
export interface KnowledgeFileResponse {
  id: string;
  agent_id: string;
  filename: string;
  file_type: KnowledgeFileType;
  file_size_bytes: number;
  status: KnowledgeFileStatus;
  uploaded_at: string;
}
export interface KnowledgeFileListResponse {
  items: KnowledgeFileResponse[];
}
export interface ChatResponse {
  id: string;
  title: string;
  agent_id?: string | null;
  agent_name?: string | null;
  project_id?: string | null;
  project_name?: string | null;
  is_archived: boolean;
  last_message_at?: string | null;
  created_at: string;
}
export interface ChatListResponse {
  items: ChatResponse[];
  pagination: PaginationMeta;
}
export interface ChatCreateRequest {
  title?: string | null;
  agent_id?: string | null;
  project_id?: string | null;
  initial_message?: string | null;
}
export const MESSAGE_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type MessageRole = typeof MESSAGE_ROLE_OPTIONS[number];
export const MESSAGE_FEEDBACK_OPTIONS = ['thumbs_up', 'thumbs_down'] as const;
export type MessageFeedback = typeof MESSAGE_FEEDBACK_OPTIONS[number];
export interface ChatMessageItem {
  id: string;
  role: MessageRole;
  content: string;
  response_time_ms?: number | null;
  feedback?: MessageFeedback | null;
  created_at: string;
}
export interface ChatDetailResponse {
  id: string;
  title: string;
  agent_id?: string | null;
  agent_name?: string | null;
  project_id?: string | null;
  project_name?: string | null;
  is_archived?: boolean;
  messages: ChatMessageItem[];
  created_at: string;
}
export interface ChatMessageRequest {
  content: string;
}
export interface ChatMessageResponse {
  user_message: ChatMessageItem;
  assistant_message: ChatMessageItem;
}
export interface MessageFeedbackRequest {
  feedback: MessageFeedback;
}
export interface MessageFeedbackResponse {
  message_id: string;
  feedback: MessageFeedback;
}
export const FAVORITE_TYPE_OPTIONS = ['agent', 'project'] as const;
export type FavoriteType = typeof FAVORITE_TYPE_OPTIONS[number];
export interface FavoriteResponse {
  id: string;
  item_type: FavoriteType;
  item_id: string;
  item_name: string;
  item_description?: string | null;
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
export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'agent_published', 'project_update', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export interface NotificationResponse {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  link_url?: string | null;
  created_at: string;
}
export interface NotificationListResponse {
  items: NotificationResponse[];
  pagination: PaginationMeta;
  unread_count: number;
}
export const CONNECTOR_TYPE_OPTIONS = ['database', 'api', 'file', 'cloud_storage'] as const;
export type ConnectorType = typeof CONNECTOR_TYPE_OPTIONS[number];
export interface ConnectorResponse {
  id: string;
  name: string;
  description?: string | null;
  type: ConnectorType;
  icon?: string | null;
  is_available: boolean;
}
export interface ConnectorListResponse {
  items: ConnectorResponse[];
}
export interface AIModelResponse {
  id: string;
  name: string;
  description: string;
  is_recommended: boolean;
  capabilities?: string[];
}
export interface AIModelListResponse {
  items: AIModelResponse[];
}
export interface InstructionTemplateResponse {
  id: string;
  name: string;
  description?: string | null;
  content: string;
}
export interface InstructionTemplateListResponse {
  items: InstructionTemplateResponse[];
}
export interface GenerateInstructionsRequest {
  agent_name: string;
  agent_description: string;
}
export interface ImproveInstructionsRequest {
  current_instructions: string;
}
export interface GenerateInstructionsResponse {
  instructions: string;
}
export const ACTIVITY_TYPE_OPTIONS = ['task', 'project', 'agent', 'chat'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];
export interface ActivityItem {
  type: ActivityType;
  description: string;
  link_url?: string | null;
  timestamp: string;
}
export interface DashboardStatsResponse {
  pending_tasks: number;
  active_projects: number;
  published_agents: number;
  total_chats: number;
  recent_activity?: ActivityItem[];
}
export const SEARCH_RESULT_TYPE_OPTIONS = ['agent', 'project', 'chat', 'task'] as const;
export type SearchResultType = typeof SEARCH_RESULT_TYPE_OPTIONS[number];
export interface SearchResultItem {
  type: SearchResultType;
  id: string;
  title: string;
  subtitle?: string | null;
  url: string;
}
export interface GlobalSearchResponse {
  results: SearchResultItem[];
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
  status?: ProjectStatus;
  page?: number;
  page_size?: number;
}
export interface AgentListParams {
  search?: string;
  category?: AgentCategory;
  status?: AgentStatus;
  model?: AIModel;
  sort_by?: 'name' | 'created_at' | 'usage_count';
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
  type?: 'agent' | 'project' | 'all';
  page?: number;
  page_size?: number;
}
export interface NotificationListParams {
  unread_only?: boolean;
  page?: number;
  page_size?: number;
}