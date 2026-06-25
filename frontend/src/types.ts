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