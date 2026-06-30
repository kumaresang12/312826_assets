export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}
export const PROJECT_STATUS_OPTIONS = ['active', 'archived', 'completed'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export interface ProjectCreate {
  name: string;
  description?: string | null;
}
export interface ProjectUpdate {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
}
export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  chat_count: number;
  created_at: string;
  updated_at: string;
}
export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
}
export interface ProjectListParams {
  search?: string;
  status?: ProjectStatus;
  sort_by?: 'name' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ChatCreate {
  title?: string | null;
  project_id?: string | null;
  agent_id?: string | null;
  initial_message?: string | null;
}
export interface ChatUpdate {
  title?: string;
  project_id?: string | null;
  is_archived?: boolean;
}
export interface ChatResponse {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  agent_id: string | null;
  agent_name: string | null;
  is_archived: boolean;
  message_count: number;
  created_at: string;
  updated_at: string;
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
  updated_at: string;
}
export interface ChatListResponse {
  items: ChatResponse[];
  pagination: PaginationMeta;
}
export interface ChatListParams {
  search?: string;
  project_id?: string;
  is_archived?: boolean;
  sort_by?: 'title' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export const MESSAGE_ROLE_OPTIONS = ['user', 'assistant', 'system'] as const;
export type MessageRole = typeof MESSAGE_ROLE_OPTIONS[number];
export const MESSAGE_FEEDBACK_OPTIONS = ['positive', 'negative', 'none'] as const;
export type MessageFeedback = typeof MESSAGE_FEEDBACK_OPTIONS[number];
export interface MessageCreate {
  content: string;
  agent_id?: string | null;
  model_id?: string | null;
  attachments?: string[] | null;
}
export interface MessageResponse {
  id: string;
  chat_id: string;
  role: MessageRole;
  content: string;
  feedback: MessageFeedback | null;
  response_time_seconds: number | null;
  created_at: string;
}
export interface MessagePairResponse {
  user_message: MessageResponse;
  assistant_message: MessageResponse;
}
export interface MessageFeedbackUpdate {
  feedback: MessageFeedback;
}
export const AGENT_STATUS_OPTIONS = ['draft', 'published', 'archived'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];
export interface AgentCreate {
  name: string;
  description?: string | null;
  icon?: string | null;
  instructions?: string | null;
  instruction_template_id?: string | null;
  model_id?: string | null;
  prompt_examples?: string[] | null;
}
export interface AgentUpdate {
  name?: string;
  description?: string | null;
  icon?: string | null;
  instructions?: string | null;
  instruction_template_id?: string | null;
  model_id?: string | null;
  prompt_examples?: string[] | null;
  current_step?: number;
}
export interface AgentResponse {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  instructions: string | null;
  instruction_template_id: string | null;
  instruction_template_name: string | null;
  model_id: string | null;
  model_name: string | null;
  prompt_examples: string[];
  status: AgentStatus;
  current_step: number;
  completion_percentage: number;
  knowledge_file_count: number;
  created_at: string;
  updated_at: string;
}
export interface AgentListResponse {
  items: AgentResponse[];
  pagination: PaginationMeta;
}
export interface AgentListParams {
  search?: string;
  status?: AgentStatus;
  sort_by?: 'name' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AgentPreviewRequest {
  message: string;
}
export interface AgentPreviewResponse {
  response: string;
  response_time_seconds: number;
}
export interface GenerateInstructionsRequest {
  template_id: string;
  agent_name?: string | null;
  agent_description?: string | null;
}
export interface ImproveInstructionsRequest {
  instructions: string;
}
export interface GenerateInstructionsResponse {
  instructions: string;
}
export const INSTRUCTION_TEMPLATE_CATEGORY_OPTIONS = ['news_digest', 'data_analyst', 'support_agent', 'researcher', 'custom'] as const;
export type InstructionTemplateCategory = typeof INSTRUCTION_TEMPLATE_CATEGORY_OPTIONS[number];
export interface InstructionTemplateResponse {
  id: string;
  name: string;
  description: string | null;
  template_content: string;
  category: InstructionTemplateCategory;
}
export const SPEED_RATING_OPTIONS = ['fast', 'balanced', 'slow'] as const;
export type SpeedRating = typeof SPEED_RATING_OPTIONS[number];
export const QUALITY_RATING_OPTIONS = ['good', 'great', 'excellent'] as const;
export type QualityRating = typeof QUALITY_RATING_OPTIONS[number];
export interface AIModelResponse {
  id: string;
  name: string;
  description: string;
  is_recommended: boolean;
  capabilities: string[];
  speed_rating: SpeedRating;
  quality_rating: QualityRating;
}
export interface ModelRecommendationRequest {
  instructions: string;
}
export interface ModelRecommendationResponse {
  recommended_model_id: string;
  reason: string;
}
export const KNOWLEDGE_FILE_TYPE_OPTIONS = ['pdf', 'docx', 'csv', 'txt'] as const;
export type KnowledgeFileType = typeof KNOWLEDGE_FILE_TYPE_OPTIONS[number];
export const KNOWLEDGE_FILE_STATUS_OPTIONS = ['uploading', 'processing', 'ready', 'failed'] as const;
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
  pagination: PaginationMeta;
}
export interface KnowledgeFileListParams {
  agent_id: string;
  page?: number;
  page_size?: number;
}
export const ENTITY_TYPE_OPTIONS = ['agent', 'chat', 'project'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export interface FavoriteCreate {
  entity_type: EntityType;
  entity_id: string;
}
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
export interface FavoriteListParams {
  entity_type?: EntityType;
  page?: number;
  page_size?: number;
}
export const MARKETPLACE_CATEGORY_OPTIONS = ['research', 'data_analysis', 'support', 'creative', 'automation'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export interface MarketplaceAgentResponse {
  id: string;
  name: string;
  description: string;
  icon: string | null;
  category: MarketplaceCategory;
  author: string;
  install_count: number;
  rating: number;
  is_installed: boolean;
  created_at: string;
}
export interface MarketplaceAgentListResponse {
  items: MarketplaceAgentResponse[];
  pagination: PaginationMeta;
}
export interface MarketplaceAgentListParams {
  search?: string;
  category?: MarketplaceCategory;
  sort_by?: 'name' | 'created_at' | 'popularity';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export const WORKLIST_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
export type WorklistPriority = typeof WORKLIST_PRIORITY_OPTIONS[number];
export const WORKLIST_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'cancelled'] as const;
export type WorklistStatus = typeof WORKLIST_STATUS_OPTIONS[number];
export interface WorklistItemCreate {
  title: string;
  description?: string | null;
  priority?: WorklistPriority;
  due_date?: string | null;
  project_id?: string | null;
}
export interface WorklistItemUpdate {
  title?: string;
  description?: string | null;
  priority?: WorklistPriority;
  status?: WorklistStatus;
  due_date?: string | null;
}
export interface WorklistItemResponse {
  id: string;
  title: string;
  description: string | null;
  priority: WorklistPriority;
  status: WorklistStatus;
  due_date: string | null;
  is_overdue: boolean;
  project_id: string | null;
  project_name: string | null;
  created_at: string;
  updated_at: string;
}
export interface WorklistItemListResponse {
  items: WorklistItemResponse[];
  pagination: PaginationMeta;
}
export interface WorklistItemListParams {
  status?: WorklistStatus;
  priority?: WorklistPriority;
  sort_by?: 'created_at' | 'due_date' | 'priority';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export const NOTIFICATION_TYPE_OPTIONS = ['agent_published', 'chat_message', 'worklist_due', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export interface NotificationResponse {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  entity_type: string | null;
  entity_id: string | null;
  created_at: string;
}
export interface NotificationListResponse {
  items: NotificationResponse[];
  pagination: PaginationMeta;
}
export interface NotificationListParams {
  is_read?: boolean;
  page?: number;
  page_size?: number;
}
export const CONNECTOR_CATEGORY_OPTIONS = ['data', 'communication', 'storage', 'api'] as const;
export type ConnectorCategory = typeof CONNECTOR_CATEGORY_OPTIONS[number];
export interface ConnectorResponse {
  id: string;
  name: string;
  description: string;
  icon: string | null;
  category: ConnectorCategory;
  is_connected: boolean;
  connected_at: string | null;
}
export interface ConnectorConnectRequest {
  config?: Record<string, unknown> | null;
}
export interface ConnectorListParams {
  category?: ConnectorCategory;
  is_connected?: boolean;
}
export interface DashboardStatsResponse {
  total_agents: number;
  published_agents: number;
  total_chats: number;
  total_projects: number;
  pending_worklist_items: number;
  recent_chats: ChatResponse[];
}
export interface GlobalSearchResponse {
  agents: AgentResponse[];
  chats: ChatResponse[];
  projects: ProjectResponse[];
}
export interface GlobalSearchParams {
  q: string;
  entity_types?: EntityType[];
}