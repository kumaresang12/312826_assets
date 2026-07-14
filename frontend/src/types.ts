// Enums
export type TaskStatus = 'PENDING' | 'INPUT_REQUIRED' | 'IN_REVIEW' | 'APPROVAL' | 'COMPLETED';
export type ProjectStatus = 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';
export type MarketplaceCategory = 'TEMPLATE' | 'SOLUTION' | 'ACCELERATOR' | 'TOOL';
export type MessageRole = 'USER' | 'ASSISTANT';
export type ActivityAction = 'TASK_COMPLETED' | 'TASK_ASSIGNED' | 'PROJECT_CREATED' | 'CHAT_STARTED' | 'STATUS_CHANGED';
export type EntityType = 'TASK' | 'PROJECT' | 'CHAT' | 'CLIENT';

// Pagination
export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

// Error
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

// Worklist
export interface WorklistClientInfo {
  id: string;
  name: string;
}

export interface WorklistProjectInfo {
  id: string;
  name: string;
}

export interface WorklistStepInfo {
  id: string;
  name: string;
  phase: string | null;
}

export interface WorklistTaskInfo {
  id: string;
  name: string;
}

export interface WorklistItemResponse {
  id: string;
  client: WorklistClientInfo;
  project: WorklistProjectInfo;
  step: WorklistStepInfo;
  task: WorklistTaskInfo;
  status: TaskStatus;
  due_date: string | null;
  assigned_at: string;
  created_at: string;
}

export interface WorklistPaginatedResponse {
  data: WorklistItemResponse[];
  pagination: PaginationMeta;
}

export interface TaskStatusUpdateRequest {
  status: TaskStatus;
}

export interface TaskStatusUpdateResponse {
  id: string;
  status: TaskStatus;
  completed_at: string | null;
  completed_by: string | null;
}

// Client
export interface ClientCreateRequest {
  name: string;
}

export interface ClientUpdateRequest {
  name?: string;
}

export interface ClientResponse {
  id: string;
  name: string;
  project_count: number;
  created_at: string;
  updated_at: string;
}

export interface ClientPaginatedResponse {
  data: ClientResponse[];
  pagination: PaginationMeta;
}

// Project
export interface ProjectCreateRequest {
  client_id: string;
  name: string;
  description?: string;
}

export interface ProjectUpdateRequest {
  name?: string;
  description?: string;
  status?: ProjectStatus;
}

export interface ProjectResponse {
  id: string;
  client_id: string;
  client_name: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  is_favorite: boolean;
  task_count: number;
  completed_task_count: number;
  created_at: string;
  updated_at: string;
}

export interface StepResponse {
  id: string;
  project_id: string;
  name: string;
  phase: string | null;
  sequence_order: number;
  task_count: number;
  completed_task_count: number;
  created_at: string;
}

export interface ProjectDetailResponse extends ProjectResponse {
  steps: StepResponse[];
}

export interface ProjectPaginatedResponse {
  data: ProjectResponse[];
  pagination: PaginationMeta;
}

// Task
export interface TaskCreateRequest {
  step_id: string;
  assignee_id?: string | null;
  name: string;
  due_date?: string | null;
}

export interface TaskUpdateRequest {
  name?: string;
  assignee_id?: string | null;
  status?: TaskStatus;
  due_date?: string | null;
}

export interface TaskResponse {
  id: string;
  step_id: string;
  assignee_id: string | null;
  assignee_name: string | null;
  name: string;
  status: TaskStatus;
  due_date: string | null;
  completed_at: string | null;
  completed_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskPaginatedResponse {
  data: TaskResponse[];
  pagination: PaginationMeta;
}

// Chat
export interface ChatCreateRequest {
  title: string;
  project_id?: string | null;
}

export interface ChatUpdateRequest {
  title?: string;
  is_archived?: boolean;
}

export interface ChatResponse {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  is_archived: boolean;
  last_message_at: string | null;
  created_at: string;
}

export interface MessageResponse {
  id: string;
  chat_id: string;
  content: string;
  role: MessageRole;
  created_at: string;
}

export interface ChatDetailResponse extends ChatResponse {
  messages: MessageResponse[];
}

export interface ChatPaginatedResponse {
  data: ChatResponse[];
  pagination: PaginationMeta;
}

export interface MessageCreateRequest {
  content: string;
  role: MessageRole;
}

export interface MessagePaginatedResponse {
  data: MessageResponse[];
  pagination: PaginationMeta;
}

export interface ArchiveChatRequest {
  is_archived: boolean;
}

export interface RecentChatsResponse {
  data: ChatResponse[];
}

// Dashboard
export interface DashboardStatsResponse {
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  overdue_tasks: number;
  active_projects: number;
  total_clients: number;
  tasks_by_status: Record<string, number>;
}

export interface ActivityResponse {
  id: string;
  action: ActivityAction;
  entity_type: EntityType;
  entity_id: string;
  entity_name: string;
  description: string;
  created_at: string;
}

export interface RecentActivityResponse {
  data: ActivityResponse[];
}

// Favorite
export interface FavoriteResponse {
  id: string;
  project_id: string;
  project: ProjectResponse;
  created_at: string;
}

export interface FavoritePaginatedResponse {
  data: FavoriteResponse[];
  pagination: PaginationMeta;
}

// Marketplace
export interface MarketplaceItemResponse {
  id: string;
  name: string;
  description: string;
  category: MarketplaceCategory;
  rating: number;
  review_count: number;
  thumbnail_url: string | null;
  created_at: string;
}

export interface MarketplaceItemDetailResponse extends MarketplaceItemResponse {
  long_description: string;
  features: string[];
  updated_at: string;
}

export interface MarketplaceItemPaginatedResponse {
  data: MarketplaceItemResponse[];
  pagination: PaginationMeta;
}

// User
export interface UserResponse {
  id: string;
  email: string;
  display_name: string;
  role: string;
  avatar_url: string | null;
  created_at: string;
}

// Navigation
export interface RecentProjectInfo {
  id: string;
  name: string;
}

export interface NavigationDataResponse {
  user: UserResponse;
  recent_projects: RecentProjectInfo[];
  recent_chats: ChatResponse[];
}

export interface HealthResponse {
  status: string;
}
