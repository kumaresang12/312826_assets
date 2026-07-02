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
  title: string;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserUpdateRequest {
  full_name?: string;
  title?: string;
  avatar_url?: string | null;
}

export const AGENT_STATUS_OPTIONS = ['draft', 'published', 'archived'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];

export const AGENT_CATEGORY_OPTIONS = ['research', 'data_analysis', 'support', 'creative', 'custom'] as const;
export type AgentCategory = typeof AGENT_CATEGORY_OPTIONS[number];

export const INSTRUCTION_TEMPLATE_OPTIONS = ['news_digest', 'data_analyst', 'support_agent', 'researcher', 'custom'] as const;
export type InstructionTemplate = typeof INSTRUCTION_TEMPLATE_OPTIONS[number];

export const SPEED_RATING_OPTIONS = ['fast', 'balanced', 'slow'] as const;
export type SpeedRating = typeof SPEED_RATING_OPTIONS[number];

export const QUALITY_RATING_OPTIONS = ['standard', 'high', 'best'] as const;
export type QualityRating = typeof QUALITY_RATING_OPTIONS[number];

export interface AIModelResponse {
  id: string;
  name: string;
  description: string;
  capabilities: string[];
  is_recommended: boolean;
  speed_rating: SpeedRating;
  quality_rating: QualityRating;
}

export interface FileResponse {
  id: string;
  filename: string;
  original_filename: string;
  file_type: FileType;
  mime_type: string;
  file_size: number;
  agent_id: string | null;
  project_id: string | null;
  uploaded_by: string;
  created_at: string;
}

export const FILE_TYPE_OPTIONS = ['pdf', 'docx', 'csv', 'txt', 'image'] as const;
export type FileType = typeof FILE_TYPE_OPTIONS[number];

export interface AgentResponse {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  instructions: string | null;
  instruction_template: InstructionTemplate | null;
  model_id: string | null;
  model: AIModelResponse | null;
  prompt_examples: string[];
  category: AgentCategory;
  status: AgentStatus;
  usage_count: number;
  created_by: string;
  creator: UserResponse | null;
  knowledge_files: FileResponse[];
  created_at: string;
  updated_at: string;
}

export interface AgentCreateRequest {
  name: string;
  description?: string | null;
  icon?: string | null;
  instructions?: string | null;
  instruction_template?: InstructionTemplate | null;
  model_id?: string | null;
  prompt_examples?: string[];
  category?: AgentCategory;
}

export interface AgentUpdateRequest {
  name?: string;
  description?: string | null;
  icon?: string | null;
  instructions?: string | null;
  instruction_template?: InstructionTemplate | null;
  model_id?: string | null;
  prompt_examples?: string[];
  category?: AgentCategory;
}

export interface AgentListResponse {
  items: AgentResponse[];
  pagination: PaginationMeta;
}

export interface AgentListParams {
  search?: string;
  status?: AgentStatus;
  model_id?: string;
  category?: AgentCategory;
  created_by?: string;
  sort_by?: 'name' | 'created_at' | 'updated_at' | 'usage_count';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface GenerateInstructionsRequest {
  agent_name: string;
  agent_description?: string | null;
  template?: InstructionTemplate | null;
}

export interface ImproveInstructionsRequest {
  current_instructions: string;
  agent_name?: string | null;
  agent_description?: string | null;
}

export interface GenerateInstructionsResponse {
  instructions: string;
  sections: {
    purpose: string;
    core_responsibilities: string;
    behavior_guidelines: string;
  };
}

export interface ModelRecommendationRequest {
  instructions: string;
  agent_name?: string | null;
  use_case?: string | null;
}

export interface ModelRecommendationResponse {
  recommended_model_id: string;
  recommended_model: AIModelResponse;
  reasoning: string;
}

export interface InstructionTemplateResponse {
  id: string;
  name: string;
  description: string;
  template_content: string;
}

export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
  agent_count: number;
  file_count: number;
  chat_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreateRequest {
  name: string;
  description?: string | null;
}

export interface ProjectUpdateRequest {
  name?: string;
  description?: string | null;
}

export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
}

export interface ProjectListParams {
  search?: string;
  sort_by?: 'name' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export const MESSAGE_ROLE_OPTIONS = ['user', 'assistant', 'system'] as const;
export type MessageRole = typeof MESSAGE_ROLE_OPTIONS[number];

export const MESSAGE_FEEDBACK_OPTIONS = ['positive', 'negative'] as const;
export type MessageFeedback = typeof MESSAGE_FEEDBACK_OPTIONS[number];

export interface MessageResponse {
  id: string;
  chat_id: string;
  role: MessageRole;
  content: string;
  attachments: FileResponse[];
  feedback: MessageFeedback | null;
  response_time_ms: number | null;
  created_at: string;
}

export interface MessageCreateRequest {
  content: string;
  attachments?: string[];
}

export interface MessageFeedbackRequest {
  feedback: MessageFeedback;
}

export interface MessagePairResponse {
  user_message: MessageResponse;
  assistant_message: MessageResponse;
}

export interface MessageListResponse {
  items: MessageResponse[];
  pagination: PaginationMeta;
}

export interface ChatResponse {
  id: string;
  title: string | null;
  agent_id: string | null;
  agent: AgentResponse | null;
  project_id: string | null;
  is_archived: boolean;
  message_count: number;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatDetailResponse {
  id: string;
  title: string | null;
  agent_id: string | null;
  agent: AgentResponse | null;
  project_id: string | null;
  is_archived: boolean;
  messages: MessageResponse[];
  created_at: string;
  updated_at: string;
}

export interface ChatCreateRequest {
  title?: string | null;
  agent_id?: string | null;
  project_id?: string | null;
  initial_message?: string | null;
}

export interface ChatUpdateRequest {
  title?: string;
  project_id?: string | null;
}

export interface ChatListResponse {
  items: ChatResponse[];
  pagination: PaginationMeta;
}

export interface ChatListParams {
  search?: string;
  project_id?: string;
  agent_id?: string;
  is_archived?: boolean;
  sort_by?: 'title' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface FileListResponse {
  items: FileResponse[];
  pagination: PaginationMeta;
}

export interface FileListParams {
  search?: string;
  file_type?: FileType;
  agent_id?: string;
  project_id?: string;
  sort_by?: 'filename' | 'created_at' | 'file_size';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface MarketplaceAgentResponse {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  category: AgentCategory;
  model: AIModelResponse | null;
  creator: UserResponse;
  usage_count: number;
  favorite_count: number;
  is_favorited: boolean;
  created_at: string;
}

export interface MarketplaceAgentDetailResponse {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  instructions: string | null;
  category: AgentCategory;
  model: AIModelResponse | null;
  prompt_examples: string[];
  creator: UserResponse;
  usage_count: number;
  favorite_count: number;
  is_favorited: boolean;
  created_at: string;
}

export interface MarketplaceAgentListResponse {
  items: MarketplaceAgentResponse[];
  pagination: PaginationMeta;
}

export interface MarketplaceAgentListParams {
  search?: string;
  category?: AgentCategory;
  model_id?: string;
  sort_by?: 'name' | 'created_at' | 'usage_count' | 'favorite_count';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export const FAVORITE_ITEM_TYPE_OPTIONS = ['agent', 'project'] as const;
export type FavoriteItemType = typeof FAVORITE_ITEM_TYPE_OPTIONS[number];

export interface FavoriteResponse {
  id: string;
  item_type: FavoriteItemType;
  item_id: string;
  agent: AgentResponse | null;
  project: ProjectResponse | null;
  created_at: string;
}

export interface FavoriteCreateRequest {
  item_type: FavoriteItemType;
  item_id: string;
}

export interface FavoriteListResponse {
  items: FavoriteResponse[];
  pagination: PaginationMeta;
}

export interface FavoriteListParams {
  type?: FavoriteItemType;
  page?: number;
  page_size?: number;
}

export const CONNECTOR_TYPE_OPTIONS = ['database', 'api', 'file_storage', 'communication'] as const;
export type ConnectorType = typeof CONNECTOR_TYPE_OPTIONS[number];

export const CONNECTOR_STATUS_OPTIONS = ['active', 'inactive', 'error'] as const;
export type ConnectorStatus = typeof CONNECTOR_STATUS_OPTIONS[number];

export interface ConnectorResponse {
  id: string;
  name: string;
  type: ConnectorType;
  description: string | null;
  status: ConnectorStatus;
  configuration: Record<string, unknown>;
  last_tested_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ConnectorCreateRequest {
  name: string;
  type: ConnectorType;
  description?: string | null;
  configuration: Record<string, unknown>;
}

export interface ConnectorUpdateRequest {
  name?: string;
  description?: string | null;
  configuration?: Record<string, unknown>;
  status?: 'active' | 'inactive';
}

export interface ConnectorListResponse {
  items: ConnectorResponse[];
  pagination: PaginationMeta;
}

export interface ConnectorListParams {
  status?: ConnectorStatus;
  type?: ConnectorType;
  page?: number;
  page_size?: number;
}

export interface ConnectorTestResponse {
  success: boolean;
  message: string;
  tested_at: string;
}

export const NOTIFICATION_TYPE_OPTIONS = ['info', 'success', 'warning', 'error'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];

export interface NotificationResponse {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  is_read: boolean;
  action_url: string | null;
  created_at: string;
}

export interface NotificationListResponse {
  items: NotificationResponse[];
  pagination: PaginationMeta;
  unread_count: number;
}

export interface NotificationListParams {
  is_read?: boolean;
  page?: number;
  page_size?: number;
}

export const WORKLIST_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'cancelled'] as const;
export type WorklistStatus = typeof WORKLIST_STATUS_OPTIONS[number];

export const WORKLIST_PRIORITY_OPTIONS = ['high', 'medium', 'low'] as const;
export type WorklistPriority = typeof WORKLIST_PRIORITY_OPTIONS[number];

export interface WorklistItemResponse {
  id: string;
  title: string;
  description: string | null;
  priority: WorklistPriority;
  status: WorklistStatus;
  due_date: string | null;
  is_overdue: boolean;
  agent_id: string | null;
  project_id: string | null;
  owner_id: string;
  created_at: string;
  updated_at: string;
}

export interface WorklistItemCreateRequest {
  title: string;
  description?: string | null;
  priority?: WorklistPriority;
  due_date?: string | null;
  agent_id?: string | null;
  project_id?: string | null;
}

export interface WorklistItemUpdateRequest {
  title?: string;
  description?: string | null;
  priority?: WorklistPriority;
  status?: WorklistStatus;
  due_date?: string | null;
}

export interface WorklistItemListResponse {
  items: WorklistItemResponse[];
  pagination: PaginationMeta;
}

export interface WorklistItemListParams {
  status?: WorklistStatus[];
  priority?: WorklistPriority[];
  sort_by?: 'title' | 'created_at' | 'due_date' | 'priority';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface DashboardStatsResponse {
  total_agents: number;
  published_agents: number;
  total_projects: number;
  total_chats: number;
  total_messages: number;
  pending_tasks: number;
  recent_activity: {
    type: string;
    description: string;
    timestamp: string;
  }[];
}