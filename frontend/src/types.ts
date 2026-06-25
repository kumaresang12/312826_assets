export const AGENT_STATUS_OPTIONS = ['active', 'inactive', 'pending'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];

export const WORKLIST_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked'] as const;
export type WorklistStatus = typeof WORKLIST_STATUS_OPTIONS[number];

export const WORKLIST_PRIORITY_OPTIONS = ['high', 'medium', 'low'] as const;
export type WorklistPriority = typeof WORKLIST_PRIORITY_OPTIONS[number];

export const NOTIFICATION_TYPE_OPTIONS = ['info', 'success', 'warning', 'error'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];

export const CONNECTOR_TYPE_OPTIONS = ['data_source', 'api', 'file_storage', 'database'] as const;
export type ConnectorType = typeof CONNECTOR_TYPE_OPTIONS[number];

export const MESSAGE_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type MessageRole = typeof MESSAGE_ROLE_OPTIONS[number];

export const SORT_BY_OPTIONS = ['name', 'created_at', 'rating', 'usage_count'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];

export const DRAFT_STATUS_OPTIONS = ['in_progress', 'completed', 'abandoned'] as const;
export type DraftStatus = typeof DRAFT_STATUS_OPTIONS[number];

export const KNOWLEDGE_FILE_TYPE_OPTIONS = ['pdf', 'docx', 'csv', 'txt'] as const;
export type KnowledgeFileType = typeof KNOWLEDGE_FILE_TYPE_OPTIONS[number];

export const KNOWLEDGE_FILE_STATUS_OPTIONS = ['uploading', 'processing', 'ready', 'failed'] as const;
export type KnowledgeFileStatus = typeof KNOWLEDGE_FILE_STATUS_OPTIONS[number];

export const STEP_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed'] as const;
export type StepStatus = typeof STEP_STATUS_OPTIONS[number];

export const STEP_NAME_OPTIONS = ['Identity', 'Instructions', 'Intelligence', 'Knowledge', 'Test & Preview', 'Publish'] as const;
export type StepName = typeof STEP_NAME_OPTIONS[number];

export const IMPROVEMENT_FOCUS_OPTIONS = ['clarity', 'completeness', 'specificity', 'all'] as const;
export type ImprovementFocus = typeof IMPROVEMENT_FOCUS_OPTIONS[number];

export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface AgentResponse {
  id: string;
  name: string;
  description: string;
  short_description: string;
  category_id: string;
  category_name: string;
  icon_url: string | null;
  status: AgentStatus;
  is_featured: boolean;
  rating: number;
  usage_count: number;
  creator_id: string;
  creator_name: string;
  capabilities: string[];
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface AgentCreateRequest {
  name: string;
  description: string;
  short_description?: string;
  category_id: string;
  icon_url?: string | null;
  capabilities?: string[];
  tags?: string[];
}

export interface AgentUpdateRequest {
  name?: string;
  description?: string;
  short_description?: string;
  category_id?: string;
  icon_url?: string | null;
  status?: AgentStatus;
  is_featured?: boolean;
  capabilities?: string[];
  tags?: string[];
}

export interface AgentListResponse {
  items: AgentResponse[];
  pagination: PaginationMeta;
}

export interface AgentListParams {
  search?: string;
  category_id?: string;
  is_featured?: boolean;
  status?: AgentStatus;
  sort_by?: SortBy;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface CategoryResponse {
  id: string;
  name: string;
  description: string;
  icon: string;
  agent_count: number;
  created_at: string;
  updated_at: string;
}

export interface CategoryCreateRequest {
  name: string;
  description?: string;
  icon?: string;
}

export interface CategoryUpdateRequest {
  name?: string;
  description?: string;
  icon?: string;
}

export interface CategoryListResponse {
  items: CategoryResponse[];
}

export interface UserResponse {
  id: string;
  name: string;
  email: string;
  title: string;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserUpdateRequest {
  name?: string;
  title?: string;
  avatar_url?: string | null;
}

export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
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
  page?: number;
  page_size?: number;
}

export interface ChatResponse {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  user_id: string;
  is_archived: boolean;
  last_message_at: string | null;
  message_count: number;
  created_at: string;
  updated_at: string;
}

export interface ChatCreateRequest {
  title?: string;
  project_id?: string | null;
  initial_message?: string;
}

export interface ChatListResponse {
  items: ChatResponse[];
  pagination: PaginationMeta;
}

export interface ChatListParams {
  project_id?: string;
  is_archived?: boolean;
  page?: number;
  page_size?: number;
}

export interface MessageResponse {
  id: string;
  chat_id: string;
  role: MessageRole;
  content: string;
  created_at: string;
}

export interface MessageCreateRequest {
  content: string;
  file_ids?: string[];
}

export interface FavoriteResponse {
  id: string;
  user_id: string;
  agent_id: string;
  agent: AgentResponse;
  created_at: string;
}

export interface FavoriteCreateRequest {
  agent_id: string;
}

export interface FavoriteListResponse {
  items: FavoriteResponse[];
  pagination: PaginationMeta;
}

export interface FavoriteListParams {
  page?: number;
  page_size?: number;
}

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
  unread_count: number;
}

export interface NotificationListParams {
  is_read?: boolean;
  page?: number;
  page_size?: number;
}

export interface ConnectorResponse {
  id: string;
  name: string;
  description: string;
  type: ConnectorType;
  icon_url: string | null;
  is_available: boolean;
  configuration_schema: Record<string, unknown>;
  created_at: string;
}

export interface ConnectorListResponse {
  items: ConnectorResponse[];
}

export interface ConnectorListParams {
  type?: ConnectorType;
}

export interface WorklistItemResponse {
  id: string;
  title: string;
  description: string | null;
  status: WorklistStatus;
  priority: WorklistPriority;
  due_date: string | null;
  project_id: string | null;
  project_name: string | null;
  assigned_to_id: string;
  created_at: string;
  updated_at: string;
}

export interface WorklistItemCreateRequest {
  title: string;
  description?: string | null;
  status?: WorklistStatus;
  priority?: WorklistPriority;
  due_date?: string | null;
  project_id?: string | null;
}

export interface WorklistItemUpdateRequest {
  title?: string;
  description?: string | null;
  status?: WorklistStatus;
  priority?: WorklistPriority;
  due_date?: string | null;
  project_id?: string | null;
}

export interface WorklistItemListResponse {
  items: WorklistItemResponse[];
  pagination: PaginationMeta;
}

export interface WorklistItemListParams {
  status?: WorklistStatus;
  priority?: WorklistPriority;
  sort_by?: 'due_date' | 'priority' | 'created_at';
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface DashboardStatsResponse {
  total_projects: number;
  total_chats: number;
  total_agents_used: number;
  pending_worklist_items: number;
  recent_chats: ChatResponse[];
  favorite_agents: AgentResponse[];
}

export interface FileUploadResponse {
  id: string;
  filename: string;
  file_size: number;
  mime_type: string;
  url: string;
  created_at: string;
}

export interface HealthResponse {
  status: string;
}

export interface ArchiveChatRequest {
  is_archived: boolean;
}

export interface MarkAllReadResponse {
  updated_count: number;
}

export interface AgentIdentityData {
  name?: string;
  description?: string;
  icon_id?: string | null;
}

export interface AgentInstructionsData {
  template_id?: string | null;
  template_name?: string | null;
  content?: string;
  purpose?: string;
  responsibilities?: string;
  behavior_guidelines?: string;
}

export interface AgentDraftResponse {
  id: string;
  status: DraftStatus;
  current_step: number;
  completion_percentage: number;
  identity?: AgentIdentityData;
  instructions?: AgentInstructionsData;
  knowledge_file_count: number;
  created_at: string;
  updated_at: string;
}

export interface AgentDraftCreateRequest {
  name?: string;
  description?: string;
}

export interface AgentDraftListResponse {
  items: AgentDraftResponse[];
  pagination: PaginationMeta;
}

export interface AgentDraftListParams {
  page?: number;
  page_size?: number;
  status?: DraftStatus;
}

export interface AgentIdentityUpdateRequest {
  name: string;
  description?: string;
  icon_id?: string | null;
}

export interface AgentInstructionsUpdateRequest {
  template_id?: string | null;
  content: string;
  purpose?: string;
  responsibilities?: string;
  behavior_guidelines?: string;
}

export interface GenerateInstructionsRequest {
  template_id: string;
  context?: string;
}

export interface ImproveInstructionsRequest {
  current_instructions: string;
  improvement_focus?: ImprovementFocus;
}

export interface GeneratedInstructionsResponse {
  content: string;
  purpose?: string;
  responsibilities?: string;
  behavior_guidelines?: string;
}

export interface KnowledgeFileResponse {
  id: string;
  filename: string;
  file_type: KnowledgeFileType;
  file_size: number;
  status: KnowledgeFileStatus;
  error_message?: string | null;
  created_at: string;
}

export interface KnowledgeFileListResponse {
  items: KnowledgeFileResponse[];
  total_size: number;
}

export interface StepStatusData {
  step_number: number;
  name: StepName;
  status: StepStatus;
  is_current?: boolean;
}

export interface DraftProgressResponse {
  draft_id: string;
  current_step: number;
  completion_percentage: number;
  steps: StepStatusData[];
}

export interface InstructionTemplateResponse {
  id: string;
  name: string;
  description: string;
  content: string;
  purpose_template?: string;
  responsibilities_template?: string;
  behavior_guidelines_template?: string;
  icon?: string;
}

export interface InstructionTemplateListResponse {
  items: InstructionTemplateResponse[];
}

export interface AgentIconResponse {
  id: string;
  name: string;
  url: string;
  category?: string;
}

export interface AgentIconListResponse {
  items: AgentIconResponse[];
}