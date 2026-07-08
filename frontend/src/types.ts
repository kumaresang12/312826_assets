export interface WorklistItem {
  id: string;
  task_name: string;
  status: 'review' | 'approval' | 'input_required' | 'completed';
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string;
  step_name: string;
  phase_name: string | null;
  due_date: string | null;
  created_at: string;
  can_complete?: boolean;
}
export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface WorklistResponse {
  items: WorklistItem[];
  pagination: PaginationMeta;
}
export interface WorklistListParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  step_id?: string;
  status?: 'review' | 'approval' | 'input_required' | 'completed';
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_name' | 'status' | 'created_at' | 'due_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TaskResponse {
  id: string;
  task_name: string;
  description: string | null;
  status: 'review' | 'approval' | 'input_required' | 'completed';
  assigned_user_id: string;
  project_id: string;
  step_id: string;
  client_id: string;
  due_date: string | null;
  completed_date: string | null;
  created_at: string;
  updated_at: string;
}
export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string | null;
  avatar_url: string | null;
}
export interface ChatSummary {
  id: string;
  title: string;
  last_activity_at: string;
}
export interface NotificationCount {
  unread_count: number;
}
export const STATUS_OPTIONS = ['review', 'approval', 'input_required', 'completed'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const AGENT_TYPE_OPTIONS = ['auto', 'reinvent'] as const;
export type AgentType = typeof AGENT_TYPE_OPTIONS[number];
export const CHAT_MESSAGE_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatMessageRole = typeof CHAT_MESSAGE_ROLE_OPTIONS[number];
export const PROMPT_CATEGORY_OPTIONS = ['whats_next', 'analysis', 'strategy', 'implementation', 'general'] as const;
export type PromptCategory = typeof PROMPT_CATEGORY_OPTIONS[number];
export interface ChatResponse {
  id: string;
  title: string;
  user_id: string;
  agent_type: AgentType;
  is_archived: boolean;
  project_id: string | null;
  created_at: string;
  last_activity_at: string;
}
export interface ChatMessage {
  id: string;
  role: ChatMessageRole;
  content: string;
  created_at: string;
}
export interface ChatCreateRequest {
  title?: string;
  agent_type?: AgentType;
  project_id?: string | null;
  initial_message?: string;
}
export interface ChatMessageRequest {
  content: string;
}
export interface ChatMessageResponse {
  user_message: ChatMessage;
  assistant_message: ChatMessage;
}
export interface ChatListResponse {
  items: ChatResponse[];
  pagination: PaginationMeta;
}
export interface PromptResponse {
  id: string;
  title: string;
  content: string;
  category: PromptCategory;
  description: string | null;
}
export interface PromptListResponse {
  items: PromptResponse[];
}