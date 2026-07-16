// Enums
export type TaskStatus = 'PENDING' | 'COMPLETED' | 'INPUT_REQUIRED' | 'APPROVAL';
export type TaskType = 'Review' | 'Approval' | 'Input Required';
export type ProjectStatus = 'ACTIVE' | 'ON_HOLD' | 'COMPLETED' | 'ARCHIVED';
export type ChatMessageRole = 'user' | 'assistant';
export type FavoriteItemType = 'project' | 'chat' | 'marketplace_item';
export type MarketplaceCategory = 'AI_STARTERS' | 'TEMPLATES' | 'TOOLS' | 'INTEGRATIONS';
export type NotificationType = 'TASK_ASSIGNED' | 'TASK_DUE' | 'PROJECT_UPDATE' | 'SYSTEM';
export type ActivityType = 'TASK_COMPLETED' | 'TASK_ASSIGNED' | 'PROJECT_CREATED' | 'CHAT_MESSAGE' | 'STATUS_CHANGED';
export type EntityType = 'task' | 'project' | 'chat';

// Summary types
export interface ClientSummary {
  id: string;
  name: string;
}

export interface ProjectSummary {
  id: string;
  name: string;
}

export interface StepSummary {
  id: string;
  name: string;
  phase: string | null;
}

export interface UserSummary {
  id: string;
  name: string;
  role: string;
}

export interface ChatSummary {
  id: string;
  title: string;
  last_activity: string;
  project_id: string | null;
}

// Pagination
export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

// Health
export interface HealthResponse {
  status: string;
  timestamp: string;
}

// Task types
export interface TaskItem {
  id: string;
  client: ClientSummary;
  project: ProjectSummary;
  step: StepSummary;
  task_name: string;
  task_type: TaskType;
  status: TaskStatus;
  assigned_at: string;
  due_date: string | null;
  completed_at: string | null;
}

export interface TaskListResponse {
  data: TaskItem[];
  pagination: PaginationMeta;
}

export interface TaskResponse {
  id: string;
  client: ClientSummary;
  project: ProjectSummary;
  step: StepSummary;
  task_name: string;
  task_type: TaskType;
  description: string | null;
  status: TaskStatus;
  assignee: UserSummary;
  assigned_at: string;
  due_date: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskStatusUpdateRequest {
  status: TaskStatus;
}

export interface TaskStatusUpdateResponse {
  task_id: string;
  previous_status: TaskStatus;
  new_status: TaskStatus;
  updated_at: string;
  updated_by: string;
}

export interface TaskExportItem {
  client_name: string;
  project_name: string;
  step_name: string;
  task_name: string;
  status: string;
  assigned_at: string;
  due_date: string | null;
  completed_at: string | null;
}

// Filter types
export interface StatusOption {
  value: TaskStatus;
  label: string;
}

export interface TaskTypeOption {
  value: string;
  label: string;
}

export interface FilterOptionsResponse {
  clients: ClientSummary[];
  projects: ProjectSummary[];
  statuses: StatusOption[];
  task_types: TaskTypeOption[];
}

// Navigation
export interface NavigationResponse {
  user: UserSummary;
  recent_chats: ChatSummary[];
  recent_projects: ProjectSummary[];
  favorites_count: number;
  unread_notifications_count: number;
}

// User types
export interface UserResponse {
  id: string;
  email: string;
  name: string;
  role: string;
  tenant_id: string;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Client types
export interface ClientResponse {
  id: string;
  name: string;
  tenant_id: string;
  is_active: boolean;
  project_count: number;
  created_at: string;
  updated_at: string;
}

export interface ClientListResponse {
  data: ClientResponse[];
  pagination: PaginationMeta;
}

export interface ClientCreateRequest {
  name: string;
}

export interface ClientUpdateRequest {
  name?: string;
  is_active?: boolean;
}

// Project types
export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  client: ClientSummary;
  status: ProjectStatus;
  task_count: number;
  created_at: string;
  updated_at: string;
}

export interface StepResponse {
  id: string;
  name: string;
  phase: string | null;
  order_index: number;
  task_count: number;
}

export interface ProjectDetailResponse {
  id: string;
  name: string;
  description: string | null;
  client: ClientSummary;
  status: ProjectStatus;
  steps: StepResponse[];
  task_count: number;
  completed_task_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectListResponse {
  data: ProjectResponse[];
  pagination: PaginationMeta;
}

export interface ProjectCreateRequest {
  name: string;
  description?: string | null;
  client_id: string;
}

export interface ProjectUpdateRequest {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
}

// Chat types
export interface ChatMessage {
  id: string;
  role: ChatMessageRole;
  content: string;
  created_at: string;
}

export interface ChatResponse {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  is_archived: boolean;
  message_count: number;
  last_activity: string;
  created_at: string;
  updated_at: string;
}

export interface ChatDetailResponse {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  is_archived: boolean;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
}

export interface ChatListResponse {
  data: ChatResponse[];
  pagination: PaginationMeta;
}

export interface ChatCreateRequest {
  title?: string;
  project_id?: string | null;
  initial_message?: string | null;
}

export interface ChatArchiveRequest {
  is_archived: boolean;
}

export interface ChatMessageRequest {
  content: string;
}

export interface ChatMessageResponse {
  user_message: ChatMessage;
  assistant_message: ChatMessage;
}

// Favorite types
export interface FavoriteResponse {
  id: string;
  item_type: FavoriteItemType;
  item_id: string;
  item_name: string;
  created_at: string;
}

export interface FavoriteListResponse {
  data: FavoriteResponse[];
}

export interface FavoriteCreateRequest {
  item_type: FavoriteItemType;
  item_id: string;
}

// Marketplace types
export interface MarketplaceItemSummary {
  id: string;
  name: string;
  description: string;
  category: MarketplaceCategory;
  icon_url: string | null;
  is_featured: boolean;
  usage_count: number;
}

export interface MarketplaceItemResponse {
  id: string;
  name: string;
  description: string;
  long_description: string | null;
  category: MarketplaceCategory;
  icon_url: string | null;
  is_featured: boolean;
  usage_count: number;
  configuration_schema: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface MarketplaceListResponse {
  data: MarketplaceItemSummary[];
  pagination: PaginationMeta;
}

// Dashboard types
export interface DashboardStatsResponse {
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  overdue_tasks: number;
  active_projects: number;
  total_clients: number;
  tasks_completed_this_week: number;
  completion_rate: number;
}

export interface ActivityItem {
  id: string;
  activity_type: ActivityType;
  description: string;
  entity_type: EntityType;
  entity_id: string;
  entity_name: string;
  created_at: string;
}

export interface RecentActivityResponse {
  data: ActivityItem[];
}

// Notification types
export interface NotificationResponse {
  id: string;
  title: string;
  message: string;
  notification_type: NotificationType;
  is_read: boolean;
  entity_type: EntityType | null;
  entity_id: string | null;
  created_at: string;
}

export interface NotificationListResponse {
  data: NotificationResponse[];
  pagination: PaginationMeta;
  unread_count: number;
}

export interface MarkAllReadResponse {
  updated_count: number;
}
