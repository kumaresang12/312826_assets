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
  workspace_id: string | null;
  preferences: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface UserUpdateRequest {
  full_name?: string;
  job_title?: string;
  avatar_url?: string | null;
  preferences?: Record<string, unknown>;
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
  description?: string | null;
}

export interface WorkspaceUpdateRequest {
  name?: string;
  description?: string | null;
}

export interface WorkspaceListResponse {
  items: WorkspaceResponse[];
  pagination: PaginationMeta;
}

export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  workspace_id: string;
  owner_id: string;
  is_favorite: boolean;
  is_archived: boolean;
  chat_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreateRequest {
  name: string;
  description?: string | null;
  workspace_id?: string;
}

export interface ProjectUpdateRequest {
  name?: string;
  description?: string | null;
}

export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
}

export const MESSAGE_ROLE_OPTIONS = ['user', 'assistant', 'system'] as const;
export type MessageRole = typeof MESSAGE_ROLE_OPTIONS[number];

export const MESSAGE_FEEDBACK_OPTIONS = ['positive', 'negative'] as const;
export type MessageFeedback = typeof MESSAGE_FEEDBACK_OPTIONS[number];

export interface ChatMessageResponse {
  id: string;
  chat_id: string;
  role: MessageRole;
  content: string;
  response_time_ms: number | null;
  feedback: MessageFeedback | null;
  created_at: string;
}

export interface ChatResponse {
  id: string;
  title: string;
  project_id: string | null;
  agent_id: string | null;
  agent_name: string | null;
  owner_id: string;
  is_archived: boolean;
  message_count: number;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatDetailResponse {
  id: string;
  title: string;
  project_id: string | null;
  agent_id: string | null;
  agent_name: string | null;
  owner_id: string;
  is_archived: boolean;
  messages: ChatMessageResponse[];
  created_at: string;
  updated_at: string;
}

export interface ChatCreateRequest {
  title?: string;
  project_id?: string | null;
  agent_id?: string | null;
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

export interface ChatMessageCreateRequest {
  content: string;
}

export interface MessageFeedbackRequest {
  feedback: MessageFeedback;
}

export const AGENT_STATUS_OPTIONS = ['draft', 'published', 'archived'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];

export const INSTRUCTION_TEMPLATE_OPTIONS = ['news_digest', 'data_analyst', 'support_agent', 'researcher', 'custom'] as const;
export type InstructionTemplate = typeof INSTRUCTION_TEMPLATE_OPTIONS[number];

export const AGENT_STEP_OPTIONS = ['identity', 'instructions', 'intelligence', 'knowledge', 'preview', 'publish'] as const;
export type AgentStep = typeof AGENT_STEP_OPTIONS[number];

export interface AgentResponse {
  id: string;
  name: string;
  description: string | null;
  icon: string;
  status: AgentStatus;
  workspace_id: string;
  owner_id: string;
  intelligence_model_id: string | null;
  intelligence_model_name: string | null;
  instructions: string | null;
  instruction_template: InstructionTemplate | null;
  is_favorite: boolean;
  completion_percentage: number;
  current_step: AgentStep;
  knowledge_file_count: number;
  example_prompt_count: number;
  published_at: string | null;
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
  icon?: string;
  workspace_id?: string;
}

export interface AgentUpdateRequest {
  name?: string;
  description?: string | null;
  icon?: string;
  instructions?: string | null;
  instruction_template?: InstructionTemplate | null;
  intelligence_model_id?: string | null;
  current_step?: AgentStep;
}

export interface DashboardStatsResponse {
  total_agents: number;
  published_agents: number;
  draft_agents: number;
  total_chats: number;
  total_projects: number;
  total_messages_today: number;
  pending_worklist_items: number;
  recent_agents: AgentResponse[];
  recent_chats: ChatResponse[];
}

export const WORKLIST_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked'] as const;
export type WorklistStatus = typeof WORKLIST_STATUS_OPTIONS[number];

export const WORKLIST_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type WorklistPriority = typeof WORKLIST_PRIORITY_OPTIONS[number];

export interface WorklistItemResponse {
  id: string;
  title: string;
  description: string | null;
  status: WorklistStatus;
  priority: WorklistPriority;
  due_date: string | null;
  assignee_id: string | null;
  project_id: string | null;
  agent_id: string | null;
  is_overdue: boolean;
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
  agent_id?: string | null;
}

export interface WorklistItemUpdateRequest {
  title?: string;
  description?: string | null;
  status?: WorklistStatus;
  priority?: WorklistPriority;
  due_date?: string | null;
}

export interface WorklistItemListResponse {
  items: WorklistItemResponse[];
  pagination: PaginationMeta;
}

export const NOTIFICATION_TYPE_OPTIONS = ['agent_published', 'chat_message', 'worklist_due', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];

export interface NotificationResponse {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  action_url: string | null;
  created_at: string;
}

export interface NotificationListResponse {
  items: NotificationResponse[];
  pagination: PaginationMeta;
  unread_count: number;
}

export interface SearchResultItem {
  id: string;
  type: 'agent' | 'project' | 'chat';
  name: string;
  description: string | null;
  highlight: string | null;
  created_at: string;
}

export interface SearchResultsResponse {
  items: SearchResultItem[];
  pagination: PaginationMeta;
  query: string;
}

export interface ProjectListParams {
  search?: string;
  workspace_id?: string;
  is_favorite?: boolean;
  is_archived?: boolean;
  sort_by?: 'name' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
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