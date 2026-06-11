export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['Pending', 'Completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const SORT_BY_OPTIONS = ['client_name', 'project_name', 'step_name', 'task_type', 'assigned_at'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export const MARKETPLACE_CATEGORY_OPTIONS = ['Starter', 'Agent', 'Template', 'Prompt'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export const FAVORITE_ENTITY_TYPE_OPTIONS = ['project', 'task', 'marketplace_item', 'chat'] as const;
export type FavoriteEntityType = typeof FAVORITE_ENTITY_TYPE_OPTIONS[number];
export const NOTIFICATION_TYPE_OPTIONS = ['info', 'success', 'warning', 'error'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];

export interface ErrorResponse { status_code: number; error_type: string; message: string; details?: Record<string, unknown> | null; }
export interface Pagination { page: number; page_size: number; total_items: number; total_pages: number; }
export interface Client { id: string; name: string; created_at: string; updated_at: string; }
export interface Project { id: string; name: string; client_id: string; client_name: string; description?: string | null; is_deleted?: boolean; created_at: string; updated_at: string; }
export interface ProjectCreateInput { name: string; client_id: string; description?: string | null; }
export interface ProjectUpdateInput { name?: string; description?: string | null; }
export interface ProjectListResponse { items: Project[]; pagination: Pagination; }
export interface ProjectListParams { search?: string; client_id?: string; page?: number; page_size?: number; }

export interface WorklistTask {
  id: string; client_id: string; client_name: string; project_id: string; project_name: string;
  journey_id?: string | null; journey_name?: string | null; step_id: string; step_name: string;
  task_type: TaskType; status: TaskStatus; assigned_at: string; completed_at?: string | null;
  created_at: string; updated_at: string;
}
export interface WorklistTaskListResponse { items: WorklistTask[]; pagination: Pagination; }
export interface WorklistTaskListParams { search?: string; client_id?: string[]; project_id?: string[]; task_type?: TaskType[]; status?: TaskStatus; sort_by?: SortBy; order?: Order; page?: number; page_size?: number; }
export interface WorklistTaskStatusUpdateInput { status: TaskStatus; }
export interface WorklistGroupedProject { project_id: string; project_name: string; step_count: number; task_count: number; tasks: WorklistTask[]; }
export interface WorklistGroupedClient { client_id: string; client_name: string; project_count: number; task_count: number; projects: WorklistGroupedProject[]; }
export interface WorklistGroupedResponse { clients: WorklistGroupedClient[]; total_tasks: number; total_clients: number; pagination: Pagination; }
export interface WorklistGroupedParams { search?: string; client_id?: string[]; project_id?: string[]; task_type?: TaskType[]; page?: number; page_size?: number; }

export interface DashboardSummary { open_tasks: number; completed_today: number; pending_approvals: number; active_projects: number; tasks_by_type: { review: number; approval: number; input_required: number; }; }
export interface MarketplaceItem { id: string; name: string; category: MarketplaceCategory; description: string; icon?: string | null; popularity?: number; created_at: string; updated_at: string; }
export interface MarketplaceListResponse { items: MarketplaceItem[]; pagination: Pagination; }
export interface MarketplaceListParams { search?: string; category?: MarketplaceCategory[]; page?: number; page_size?: number; }
export interface Favorite { id: string; entity_type: FavoriteEntityType; entity_id: string; label: string; created_at: string; }
export interface FavoriteCreateInput { entity_type: FavoriteEntityType; entity_id: string; label: string; }
export interface FavoriteListResponse { items: Favorite[]; pagination: Pagination; }
export interface FavoriteListParams { search?: string; entity_type?: FavoriteEntityType; page?: number; page_size?: number; }
export interface Notification { id: string; title: string; message: string; type?: NotificationType; is_read: boolean; link?: string | null; created_at: string; }
export interface NotificationReadUpdateInput { is_read: boolean; }
export interface NotificationListResponse { items: Notification[]; unread_count: number; pagination: Pagination; }
export interface NotificationListParams { unread_only?: boolean; page?: number; page_size?: number; }
export interface Chat { id: string; title: string; preview?: string | null; created_at: string; updated_at: string; }
export interface ChatCreateInput { title: string; initial_message?: string | null; }
export interface ChatListResponse { items: Chat[]; pagination: Pagination; }
export interface ChatListParams { search?: string; page?: number; page_size?: number; }
export interface ClientListParams { search?: string; }