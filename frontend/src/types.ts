// Enums as string literal unions
export type TaskStatus = 'pending' | 'in_progress' | 'approval' | 'input_required' | 'completed';
export type ProjectStatus = 'active' | 'completed' | 'archived';
export type ChatContext = 'worklist' | 'project' | 'general';
export type MessageRole = 'user' | 'assistant';
export type ActivityType = 'task_completed' | 'task_assigned' | 'project_created' | 'chat_started' | 'status_changed';
export type MarketplaceCategory = 'template' | 'accelerator' | 'integration' | 'tool';
export type ArchiveType = 'project' | 'chat';

// Base interfaces
export interface PaginationInfo {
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

// Client interfaces
export interface ClientInfo {
  id: string;
  name: string;
}

export interface ClientListResponse {
  data: ClientInfo[];
  pagination: PaginationInfo;
}

// Project interfaces
export interface ProjectInfo {
  id: string;
  name: string;
}

export interface StepInfo {
  id: string;
  name: string;
  phase?: string | null;
}

export interface TaskInfo {
  id: string;
  name: string;
  description?: string | null;
}

export interface TaskSummary {
  total: number;
  completed: number;
  pending: number;
  in_progress: number;
}

export interface CreateProjectRequest {
  name: string;
  client_id: string;
  description?: string | null;
}

export interface UpdateProjectRequest {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
}

export interface ProjectResponse {
  id: string;
  name: string;
  description?: string | null;
  client: ClientInfo;
  status: ProjectStatus;
  is_favorite?: boolean;
  created_at: string;
  updated_at?: string | null;
}

export interface ProjectDetailResponse {
  id: string;
  name: string;
  description?: string | null;
  client: ClientInfo;
  status: ProjectStatus;
  is_favorite?: boolean;
  steps: StepInfo[];
  task_summary: TaskSummary;
  created_at: string;
  updated_at?: string | null;
}

export interface ProjectListResponse {
  data: ProjectResponse[];
  pagination: PaginationInfo;
}

// Worklist Task interfaces
export interface WorklistTaskItem {
  id: string;
  client: ClientInfo;
  project: ProjectInfo;
  step: StepInfo;
  task: TaskInfo;
  status: TaskStatus;
  assigned_at: string;
  due_date?: string | null;
  can_complete?: boolean;
}

export interface WorklistTaskListResponse {
  data: WorklistTaskItem[];
  pagination: PaginationInfo;
}

export interface TaskStatusUpdateRequest {
  status: TaskStatus;
}

export interface TaskStatusUpdateResponse {
  id: string;
  status: TaskStatus;
  updated_at: string;
  updated_by: string;
}

// Chat interfaces
export interface RecentChatItem {
  id: string;
  project_name: string;
  last_message: string;
  truncated_name: string;
}

export interface RecentChatsResponse {
  chats: RecentChatItem[];
}

export interface CreateChatRequest {
  project_id?: string | null;
  context?: ChatContext;
  title?: string | null;
}

export interface ChatResponse {
  id: string;
  project_id?: string | null;
  project_name?: string | null;
  title?: string | null;
  context: ChatContext;
  is_archived: boolean;
  created_at: string;
  updated_at?: string | null;
}

export interface ChatMessageItem {
  id: string;
  role: MessageRole;
  content: string;
  created_at: string;
}

export interface ChatDetailResponse {
  id: string;
  project_id?: string | null;
  project_name?: string | null;
  title?: string | null;
  context: ChatContext;
  is_archived: boolean;
  messages: ChatMessageItem[];
  created_at: string;
  updated_at?: string | null;
}

export interface ChatListResponse {
  data: ChatResponse[];
  pagination: PaginationInfo;
}

export interface ArchiveChatRequest {
  is_archived: boolean;
}

export interface SendMessageRequest {
  content: string;
}

export interface ChatMessageResponse {
  user_message: ChatMessageItem;
  assistant_message: ChatMessageItem;
}

// Dashboard interfaces
export interface DashboardStatsResponse {
  tasks_pending: number;
  tasks_in_progress: number;
  tasks_completed_today: number;
  tasks_requiring_input: number;
  active_projects: number;
  recent_completions: number;
}

export interface ActivityItem {
  id: string;
  type: ActivityType;
  description: string;
  project_name?: string | null;
  client_name?: string | null;
  timestamp: string;
}

export interface ActivityListResponse {
  data: ActivityItem[];
}

// Favorite interfaces
export interface FavoriteResponse {
  id: string;
  project_id: string;
  project?: ProjectResponse | null;
  created_at: string;
}

export interface FavoriteListResponse {
  data: FavoriteResponse[];
  pagination: PaginationInfo;
}

// Marketplace interfaces
export interface MarketplaceItemResponse {
  id: string;
  name: string;
  category: MarketplaceCategory;
  description: string;
  icon_url?: string | null;
  popularity: number;
  created_at: string;
}

export interface MarketplaceItemDetailResponse {
  id: string;
  name: string;
  category: MarketplaceCategory;
  description: string;
  long_description?: string | null;
  icon_url?: string | null;
  features: string[];
  popularity: number;
  documentation_url?: string | null;
  created_at: string;
}

export interface MarketplaceItemListResponse {
  data: MarketplaceItemResponse[];
  pagination: PaginationInfo;
}

// Archive interfaces
export interface ArchiveItem {
  id: string;
  type: ArchiveType;
  name: string;
  original_id?: string | null;
  client_name?: string | null;
  archived_at: string;
}

export interface ArchiveListResponse {
  data: ArchiveItem[];
  pagination: PaginationInfo;
}

export interface RestoreArchiveResponse {
  id: string;
  type: ArchiveType;
  restored_id: string;
  message: string;
}

// User interfaces
export interface UserProfileResponse {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url?: string | null;
  tenant_id: string;
}
