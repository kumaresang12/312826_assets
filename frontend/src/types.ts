// Enums
export type TaskStatus = "Review" | "Approval" | "Completed" | "Input Required";
export type ProjectStatus = "Active" | "Completed" | "On Hold";
export type ClientStatus = "Active" | "Inactive";
export type MessageRole = "user" | "assistant";
export type EntityType = "project" | "chat";
export type ActivityType = "task_completed" | "task_assigned" | "project_created" | "chat_started" | "task_updated";
export type ActivityEntityType = "task" | "project" | "chat";
export type MarketplaceCategory = "templates" | "integrations" | "ai_starters";
export type NotificationType = "task_assigned" | "task_completed" | "project_update" | "chat_message" | "system";
export type FavoriteType = "project" | "chat" | "all";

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

// Task
export interface TaskResponse {
  id: string;
  project_id: string;
  assignee_id: string;
  client_id: string;
  title: string;
  step: string;
  status: TaskStatus;
  client_name: string;
  project_name: string;
  assignee_name: string;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

export interface TaskCreateRequest {
  project_id: string;
  assignee_id: string;
  title: string;
  step: string;
  status?: TaskStatus;
}

export interface TaskUpdateRequest {
  assignee_id?: string;
  title?: string;
  step?: string;
  status?: TaskStatus;
}

export interface CompleteTaskRequest {
  completed_at?: string;
}

export interface WorklistPaginatedResponse {
  items: TaskResponse[];
  pagination: PaginationMeta;
}

export interface TaskPaginatedResponse {
  items: TaskResponse[];
  pagination: PaginationMeta;
}

// Project
export interface ProjectResponse {
  id: string;
  client_id: string;
  name: string;
  description: string | null;
  type: string;
  phase: string;
  status: ProjectStatus;
  client_name: string;
  is_favorite: boolean;
  task_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreateRequest {
  client_id: string;
  name: string;
  description?: string;
  type: string;
  phase: string;
  status?: ProjectStatus;
}

export interface ProjectUpdateRequest {
  name?: string;
  description?: string;
  type?: string;
  phase?: string;
  status?: ProjectStatus;
}

export interface ProjectPaginatedResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
}

// Client
export interface ClientResponse {
  id: string;
  tenant_id: string;
  name: string;
  status: ClientStatus;
  project_count: number;
  created_at: string;
  updated_at: string;
}

export interface ClientCreateRequest {
  name: string;
  status?: ClientStatus;
}

export interface ClientUpdateRequest {
  name?: string;
  status?: ClientStatus;
}

export interface ClientPaginatedResponse {
  items: ClientResponse[];
  pagination: PaginationMeta;
}

// Chat
export interface ChatMessageItem {
  id: string;
  role: MessageRole;
  content: string;
  created_at: string;
}

export interface ChatResponse {
  id: string;
  user_id: string;
  project_id: string | null;
  title: string;
  archived: boolean;
  project_name: string | null;
  message_count: number;
  last_message_at: string | null;
  created_at: string;
}

export interface ChatDetailResponse {
  id: string;
  user_id: string;
  project_id: string | null;
  title: string;
  archived: boolean;
  messages: ChatMessageItem[];
  created_at: string;
}

export interface ChatCreateRequest {
  project_id?: string;
  title?: string;
}

export interface ArchiveChatRequest {
  archived: boolean;
}

export interface ChatMessageRequest {
  content: string;
}

export interface ChatMessageResponse {
  user_message: ChatMessageItem;
  assistant_message: ChatMessageItem;
}

export interface ChatListResponse {
  items: ChatResponse[];
  total_count: number;
}

// User
export interface UserProfileResponse {
  id: string;
  tenant_id: string;
  name: string;
  email: string;
  role: string;
  avatar_url: string | null;
  created_at: string;
}

export interface UserProfileUpdateRequest {
  name?: string;
  avatar_url?: string;
}

// Dashboard
export interface DashboardStatsResponse {
  total_tasks: number;
  tasks_pending_review: number;
  tasks_pending_approval: number;
  tasks_completed: number;
  tasks_input_required: number;
  active_projects: number;
  total_clients: number;
  recent_chats: number;
}

export interface ActivityItem {
  id: string;
  type: ActivityType;
  description: string;
  entity_type: ActivityEntityType;
  entity_id: string;
  entity_name: string;
  created_at: string;
}

export interface ActivityListResponse {
  items: ActivityItem[];
}

// Favorites
export interface FavoriteResponse {
  id: string;
  user_id: string;
  entity_type: EntityType;
  entity_id: string;
  entity_name: string;
  created_at: string;
}

export interface FavoriteListResponse {
  items: FavoriteResponse[];
}

// Marketplace
export interface MarketplaceItemResponse {
  id: string;
  name: string;
  description: string;
  category: MarketplaceCategory;
  icon_url: string | null;
  install_count: number;
  rating: number | null;
  is_installed: boolean;
  created_at: string;
}

export interface MarketplaceItemDetailResponse {
  id: string;
  name: string;
  description: string;
  long_description: string | null;
  category: MarketplaceCategory;
  icon_url: string | null;
  screenshots: string[];
  install_count: number;
  rating: number | null;
  is_installed: boolean;
  version: string | null;
  publisher: string | null;
  created_at: string;
  updated_at: string;
}

export interface MarketplacePaginatedResponse {
  items: MarketplaceItemResponse[];
  pagination: PaginationMeta;
}

export interface InstallMarketplaceItemRequest {
  project_id?: string;
}

export interface InstallationResponse {
  id: string;
  marketplace_item_id: string;
  user_id: string;
  project_id: string | null;
  installed_at: string;
}

// Notifications
export interface NotificationResponse {
  id: string;
  user_id: string;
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
  unread_count: number;
}

export interface MarkAllReadResponse {
  updated_count: number;
}
