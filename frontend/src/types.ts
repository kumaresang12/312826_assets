export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface FAQResponse {
  id: string;
  question: string;
  answer: string;
  category: string;
  tags: string[];
  is_published: boolean;
  view_count: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}
export interface FAQListResponse {
  items: FAQResponse[];
  pagination: PaginationMeta;
}
export interface FAQCreateRequest {
  question: string;
  answer: string;
  category: string;
  tags?: string[];
  is_published?: boolean;
  sort_order?: number;
}
export interface FAQUpdateRequest {
  question?: string;
  answer?: string;
  category?: string;
  tags?: string[];
  is_published?: boolean;
  sort_order?: number;
}
export interface SupportGuideResponse {
  id: string;
  title: string;
  content: string;
  category: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  tags: string[];
  is_published: boolean;
  view_count: number;
  estimated_time_minutes: number;
  created_at: string;
  updated_at: string;
}
export interface SupportGuideListResponse {
  items: SupportGuideResponse[];
  pagination: PaginationMeta;
}
export interface SupportGuideCreateRequest {
  title: string;
  content: string;
  category: string;
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
  tags?: string[];
  is_published?: boolean;
  estimated_time_minutes?: number;
}
export interface SupportGuideUpdateRequest {
  title?: string;
  content?: string;
  category?: string;
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
  tags?: string[];
  is_published?: boolean;
  estimated_time_minutes?: number;
}
export const DIFFICULTY_OPTIONS = ['beginner', 'intermediate', 'advanced'] as const;
export type Difficulty = typeof DIFFICULTY_OPTIONS[number];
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
  completed_at: string | null;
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
export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export interface ProjectResponse {
  id: string;
  name: string;
  description: string;
  client_id: string;
  client_name: string;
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
  client_id: string;
  description?: string;
  status?: ProjectStatus;
}
export interface ProjectUpdateRequest {
  name?: string;
  description?: string;
  status?: ProjectStatus;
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
export const AGENT_STATUS_OPTIONS = ['draft', 'published', 'archived'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];
export const INSTRUCTION_TEMPLATE_OPTIONS = ['News Digest', 'Data Analyst', 'Support Agent', 'Researcher', 'Custom'] as const;
export type InstructionTemplate = typeof INSTRUCTION_TEMPLATE_OPTIONS[number];
export interface AgentResponse {
  id: string;
  name: string;
  description: string;
  icon: string;
  instructions: string;
  instruction_template: string;
  model_id: string;
  model_name: string;
  prompt_examples: string[];
  status: AgentStatus;
  completion_percentage: number;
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
  instructions?: string;
  instruction_template?: InstructionTemplate;
  model_id?: string;
  prompt_examples?: string[];
}
export interface AgentUpdateRequest {
  name?: string;
  description?: string;
  icon?: string;
  instructions?: string;
  instruction_template?: InstructionTemplate;
  model_id?: string;
  prompt_examples?: string[];
}
export const KNOWLEDGE_FILE_STATUS_OPTIONS = ['processing', 'ready', 'failed'] as const;
export type KnowledgeFileStatus = typeof KNOWLEDGE_FILE_STATUS_OPTIONS[number];
export interface KnowledgeFileResponse {
  id: string;
  agent_id: string;
  filename: string;
  file_type: string;
  file_size_bytes: number;
  status: KnowledgeFileStatus;
  created_at: string;
}
export interface KnowledgeFileListResponse {
  items: KnowledgeFileResponse[];
}
export interface AgentPreviewRequest {
  message: string;
}
export interface AgentPreviewResponse {
  response: string;
  response_time_ms: number;
}
export const MESSAGE_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type MessageRole = typeof MESSAGE_ROLE_OPTIONS[number];
export const MESSAGE_FEEDBACK_OPTIONS = ['positive', 'negative'] as const;
export type MessageFeedback = typeof MESSAGE_FEEDBACK_OPTIONS[number];
export interface ChatMessageItem {
  id: string;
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
  messages: ChatMessageItem[];
  created_at: string;
  updated_at: string;
}
export interface ChatListResponse {
  items: ChatResponse[];
  pagination: PaginationMeta;
}
export interface ChatCreateRequest {
  title?: string;
  project_id?: string | null;
  agent_id?: string | null;
  initial_message?: string;
}
export interface ChatUpdateRequest {
  title?: string;
  is_archived?: boolean;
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
export interface AIModelResponse {
  id: string;
  name: string;
  description: string;
  is_recommended: boolean;
}
export interface AIModelListResponse {
  items: AIModelResponse[];
}
export const FAVORITE_TYPE_OPTIONS = ['project', 'chat', 'agent'] as const;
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
export const NOTIFICATION_TYPE_OPTIONS = ['task', 'agent', 'system'] as const;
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
export interface DashboardStatsResponse {
  pending_tasks: number;
  active_projects: number;
  published_agents: number;
  recent_chats: number;
}
export interface MarketplaceAgentResponse {
  id: string;
  name: string;
  description: string;
  category: string;
  icon: string;
  rating: number;
  downloads: number;
  author: string;
  is_installed: boolean;
  created_at: string;
}
export interface MarketplaceAgentListResponse {
  items: MarketplaceAgentResponse[];
  pagination: PaginationMeta;
}
export interface ConnectorResponse {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  is_connected: boolean;
}
export interface ConnectorListResponse {
  items: ConnectorResponse[];
}
export interface AgentIdentityData {
  name: string;
  description: string;
  icon: string;
}
export interface AgentInstructionsData {
  instructions: string;
  instruction_template: InstructionTemplate;
}
export interface AgentIntelligenceData {
  model_id: string;
  prompt_examples: string[];
}