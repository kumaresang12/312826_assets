export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface UserResponse {
  id: string;
  email: string;
  full_name: string;
  job_title: string;
  avatar_url: string | null;
  theme_preference: ThemePreference;
  created_at: string;
  updated_at: string;
}
export const THEME_PREFERENCE_OPTIONS = ['light', 'dark', 'auto'] as const;
export type ThemePreference = typeof THEME_PREFERENCE_OPTIONS[number];
export interface UserUpdateRequest {
  full_name?: string;
  job_title?: string;
  avatar_url?: string;
  theme_preference?: ThemePreference;
}
export interface WorkspaceResponse {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
  created_at: string;
  updated_at: string;
}
export interface WorkspaceCreateRequest {
  name: string;
  description?: string;
}
export interface WorkspaceUpdateRequest {
  name?: string;
  description?: string;
}
export interface WorkspaceListResponse {
  items: WorkspaceResponse[];
  pagination: PaginationMeta;
}
export const PROJECT_STATUS_OPTIONS = ['active', 'archived', 'draft'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  workspace_id: string;
  status: ProjectStatus;
  file_count: number;
  created_at: string;
  updated_at: string;
}
export interface ProjectCreateRequest {
  name: string;
  description?: string;
  workspace_id: string;
}
export interface ProjectUpdateRequest {
  name?: string;
  description?: string;
  status?: ProjectStatus;
}
export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
}
export interface ProjectListParams {
  search?: string;
  workspace_id?: string;
  status?: ProjectStatus;
  sort_by?: 'name' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export const PROJECT_FILE_TYPE_OPTIONS = ['pdf', 'docx', 'csv', 'txt', 'image'] as const;
export type ProjectFileType = typeof PROJECT_FILE_TYPE_OPTIONS[number];
export interface ProjectFileResponse {
  id: string;
  project_id: string;
  file_name: string;
  file_type: ProjectFileType;
  file_size: number;
  file_url: string;
  description: string | null;
  created_at: string;
}
export interface ProjectFileListResponse {
  items: ProjectFileResponse[];
  pagination: PaginationMeta;
}
export const AGENT_STATUS_OPTIONS = ['draft', 'published', 'archived'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];
export interface AgentResponse {
  id: string;
  name: string;
  description: string | null;
  icon: string;
  instructions: string | null;
  instruction_template_id: string | null;
  model_id: string | null;
  model_name: string | null;
  workspace_id: string;
  status: AgentStatus;
  creation_step: number;
  completion_percentage: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface AgentCreateRequest {
  name: string;
  description?: string;
  icon?: string;
  workspace_id: string;
}
export interface AgentUpdateRequest {
  name?: string;
  description?: string;
  icon?: string;
  instructions?: string;
  instruction_template_id?: string;
  model_id?: string;
  creation_step?: number;
}
export interface AgentListResponse {
  items: AgentResponse[];
  pagination: PaginationMeta;
}
export const INSTRUCTION_TEMPLATE_CATEGORY_OPTIONS = ['news_digest', 'data_analyst', 'support_agent', 'researcher', 'custom'] as const;
export type InstructionTemplateCategory = typeof INSTRUCTION_TEMPLATE_CATEGORY_OPTIONS[number];
export interface InstructionTemplateResponse {
  id: string;
  name: string;
  category: InstructionTemplateCategory;
  template_content: string;
  description: string;
  created_at: string;
}
export interface InstructionTemplateListResponse {
  items: InstructionTemplateResponse[];
  pagination: PaginationMeta;
}
export interface InstructionGenerateRequest {
  agent_name: string;
  agent_description?: string;
  template_id?: string;
}
export interface InstructionImproveRequest {
  current_instructions: string;
  improvement_focus?: string;
}
export interface InstructionGenerateResponse {
  generated_instructions: string;
}
export const MODEL_CAPABILITY_OPTIONS = ['reasoning', 'speed', 'creative', 'balanced'] as const;
export type ModelCapability = typeof MODEL_CAPABILITY_OPTIONS[number];
export interface IntelligenceModelResponse {
  id: string;
  name: string;
  display_name: string;
  description: string;
  capability: ModelCapability;
  is_recommended: boolean;
  created_at: string;
}
export interface IntelligenceModelListResponse {
  items: IntelligenceModelResponse[];
  pagination: PaginationMeta;
}
export interface ModelRecommendRequest {
  instructions: string;
}
export interface ModelRecommendResponse {
  recommended_model_id: string;
  recommended_model_name: string;
  reason: string;
}
export interface PromptExampleResponse {
  id: string;
  agent_id: string;
  prompt_text: string;
  is_visible: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}
export interface PromptExampleCreateRequest {
  agent_id: string;
  prompt_text: string;
  is_visible?: boolean;
}
export interface PromptExampleUpdateRequest {
  prompt_text?: string;
  is_visible?: boolean;
  display_order?: number;
}
export interface PromptExampleListResponse {
  items: PromptExampleResponse[];
  pagination: PaginationMeta;
}
export const KNOWLEDGE_FILE_TYPE_OPTIONS = ['pdf', 'docx', 'csv', 'txt'] as const;
export type KnowledgeFileType = typeof KNOWLEDGE_FILE_TYPE_OPTIONS[number];
export const KNOWLEDGE_FILE_STATUS_OPTIONS = ['uploading', 'processing', 'ready', 'failed'] as const;
export type KnowledgeFileStatus = typeof KNOWLEDGE_FILE_STATUS_OPTIONS[number];
export interface KnowledgeFileResponse {
  id: string;
  agent_id: string;
  file_name: string;
  file_type: KnowledgeFileType;
  file_size: number;
  status: KnowledgeFileStatus;
  created_at: string;
}
export interface KnowledgeFileListResponse {
  items: KnowledgeFileResponse[];
  pagination: PaginationMeta;
}
export const CHAT_STATUS_OPTIONS = ['active', 'archived'] as const;
export type ChatStatus = typeof CHAT_STATUS_OPTIONS[number];
export interface ChatResponse {
  id: string;
  title: string;
  agent_id: string | null;
  agent_name: string | null;
  project_id: string | null;
  user_id: string;
  status: ChatStatus;
  message_count: number;
  created_at: string;
  updated_at: string;
}
export interface ChatDetailResponse {
  id: string;
  title: string;
  agent_id: string | null;
  agent_name: string | null;
  project_id: string | null;
  user_id: string;
  status: ChatStatus;
  messages: MessageResponse[];
  created_at: string;
  updated_at: string;
}
export interface ChatCreateRequest {
  title?: string;
  agent_id?: string;
  project_id?: string;
}
export interface ChatUpdateRequest {
  title?: string;
  project_id?: string;
}
export interface ChatListResponse {
  items: ChatResponse[];
  pagination: PaginationMeta;
}
export interface ChatListParams {
  search?: string;
  agent_id?: string;
  project_id?: string;
  status?: ChatStatus;
  sort_by?: 'title' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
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
export interface MessageCreateRequest {
  chat_id: string;
  content: string;
}
export interface MessagePairResponse {
  user_message: MessageResponse;
  assistant_message: MessageResponse;
}
export interface MessageFeedbackRequest {
  feedback: MessageFeedback;
}
export interface MessageListResponse {
  items: MessageResponse[];
  pagination: PaginationMeta;
}
export const CONNECTOR_TYPE_OPTIONS = ['database', 'api', 'file_system', 'cloud_storage', 'messaging'] as const;
export type ConnectorType = typeof CONNECTOR_TYPE_OPTIONS[number];
export const CONNECTOR_STATUS_OPTIONS = ['active', 'inactive', 'error'] as const;
export type ConnectorStatus = typeof CONNECTOR_STATUS_OPTIONS[number];
export interface ConnectorResponse {
  id: string;
  name: string;
  type: ConnectorType;
  configuration: Record<string, unknown>;
  status: ConnectorStatus;
  last_connected_at: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}
export interface ConnectorCreateRequest {
  name: string;
  type: ConnectorType;
  configuration: Record<string, unknown>;
}
export interface ConnectorUpdateRequest {
  name?: string;
  configuration?: Record<string, unknown>;
}
export interface ConnectorListResponse {
  items: ConnectorResponse[];
  pagination: PaginationMeta;
}
export interface ConnectorListParams {
  search?: string;
  type?: ConnectorType;
  status?: ConnectorStatus;
  page?: number;
  page_size?: number;
}
export interface ConnectorTestResponse {
  success: boolean;
  message: string;
  latency_ms: number;
}
export const FAVORITE_ENTITY_TYPE_OPTIONS = ['agent', 'chat', 'project'] as const;
export type FavoriteEntityType = typeof FAVORITE_ENTITY_TYPE_OPTIONS[number];
export interface FavoriteResponse {
  id: string;
  user_id: string;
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
export const NOTIFICATION_TYPE_OPTIONS = ['info', 'success', 'warning', 'error'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export interface NotificationResponse {
  id: string;
  user_id: string;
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
export interface NotificationCountResponse {
  unread_count: number;
}
export const WORKLIST_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'cancelled'] as const;
export type WorklistStatus = typeof WORKLIST_STATUS_OPTIONS[number];
export const WORKLIST_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
export type WorklistPriority = typeof WORKLIST_PRIORITY_OPTIONS[number];
export interface WorklistItemResponse {
  id: string;
  title: string;
  description: string | null;
  status: WorklistStatus;
  priority: WorklistPriority;
  due_date: string | null;
  assigned_to: string;
  project_id: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface WorklistItemCreateRequest {
  title: string;
  description?: string;
  priority?: WorklistPriority;
  due_date?: string;
  project_id?: string;
}
export interface WorklistItemUpdateRequest {
  title?: string;
  description?: string;
  status?: WorklistStatus;
  priority?: WorklistPriority;
  due_date?: string;
}
export interface WorklistItemListResponse {
  items: WorklistItemResponse[];
  pagination: PaginationMeta;
}
export interface WorklistListParams {
  search?: string;
  status?: WorklistStatus;
  priority?: WorklistPriority;
  sort_by?: 'title' | 'due_date' | 'priority' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export const MARKETPLACE_CATEGORY_OPTIONS = ['productivity', 'research', 'data_analysis', 'creative', 'support', 'automation'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export interface MarketplaceAgentResponse {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: MarketplaceCategory;
  author_name: string;
  rating: number;
  install_count: number;
  preview_instructions: string;
  created_at: string;
}
export interface MarketplaceAgentListResponse {
  items: MarketplaceAgentResponse[];
  pagination: PaginationMeta;
}
export interface DashboardStatsResponse {
  total_agents: number;
  published_agents: number;
  total_chats: number;
  active_chats: number;
  total_projects: number;
  pending_worklist_items: number;
  recent_activity: Array<{
    type: string;
    message: string;
    timestamp: string;
  }>;
}
export const ARCHIVE_ENTITY_TYPE_OPTIONS = ['chat', 'project'] as const;
export type ArchiveEntityType = typeof ARCHIVE_ENTITY_TYPE_OPTIONS[number];
export interface ArchiveItemResponse {
  id: string;
  entity_type: ArchiveEntityType;
  entity_id: string;
  entity_name: string;
  archived_at: string;
}
export interface ArchiveListResponse {
  items: ArchiveItemResponse[];
  pagination: PaginationMeta;
}
export interface ArchiveListParams {
  entity_type?: ArchiveEntityType;
  search?: string;
  page?: number;
  page_size?: number;
}