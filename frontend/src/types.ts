export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url: string | null;
  created_at: string;
}

export const NOTIFICATION_TYPE_OPTIONS = ['info', 'success', 'warning', 'error'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];

export interface NotificationResponse {
  id: string;
  title: string;
  message: string;
  notification_type: NotificationType;
  is_read: boolean;
  created_at: string;
}

export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface NotificationListResponse {
  items: NotificationResponse[];
  pagination: PaginationMeta;
}

export interface NotificationListParams {
  is_read?: boolean;
  page?: number;
  page_size?: number;
}

export interface ChatSessionCreate {
  agent_id?: string;
  title?: string;
}

export interface ChatSessionResponse {
  id: string;
  title: string;
  agent_id: string | null;
  agent_name: string | null;
  is_archived: boolean;
  message_count: number;
  created_at: string;
  updated_at: string;
}

export interface ChatSessionListResponse {
  items: ChatSessionResponse[];
  pagination: PaginationMeta;
}

export const CHAT_SESSION_SORT_BY_OPTIONS = ['title', 'created_at', 'updated_at'] as const;
export type ChatSessionSortBy = typeof CHAT_SESSION_SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export interface ChatSessionListParams {
  search?: string;
  agent_id?: string;
  is_archived?: boolean;
  sort_by?: ChatSessionSortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}

export interface DashboardStatsResponse {
  total_agents: number;
  published_agents: number;
  draft_agents: number;
  total_projects: number;
  total_chats: number;
  pending_worklist_items: number;
  favorites_count: number;
}

export const ACTIVITY_TYPE_OPTIONS = ['agent_created', 'agent_published', 'chat_started', 'project_created', 'file_uploaded'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];

export interface RecentActivityResponse {
  id: string;
  activity_type: ActivityType;
  entity_type: string;
  entity_id: string;
  entity_name: string;
  description: string;
  created_at: string;
}

export interface RecentActivityListResponse {
  items: RecentActivityResponse[];
}

export interface RecentActivityParams {
  limit?: number;
}

export interface NotificationCountResponse {
  unread_count: number;
}

export interface HealthResponse {
  status: string;
}

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}