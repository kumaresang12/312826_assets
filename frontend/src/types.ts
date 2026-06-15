export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['pending', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'on_hold', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const PROJECT_ROLE_OPTIONS = ['owner', 'admin', 'member', 'viewer'] as const;
export type ProjectRole = typeof PROJECT_ROLE_OPTIONS[number];

export const MARKETPLACE_CATEGORY_OPTIONS = ['ai_starter', 'template', 'tool', 'integration'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];

export const FAVORITE_TYPE_OPTIONS = ['project', 'chat', 'marketplace_item'] as const;
export type FavoriteType = typeof FAVORITE_TYPE_OPTIONS[number];

export const CHAT_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatRole = typeof CHAT_ROLE_OPTIONS[number];

export const ACTIVITY_TYPE_OPTIONS = ['task_completed', 'task_assigned', 'project_created', 'chat_message'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];

export const SORT_BY_WORKLIST_OPTIONS = ['client_name', 'project_name', 'step_name', 'task_type', 'assigned_at'] as const;
export type SortByWorklist = typeof SORT_BY_WORKLIST_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export const VIEW_OPTIONS = ['flat', 'grouped'] as const;
export type View = typeof VIEW_OPTIONS[number];

export interface WorklistTask {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string;
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
  assigned_at: string;
  completed_at: string | null;
}

export interface WorklistTaskResponse {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string;
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
  assigned_at: string;
  completed_at: string | null;
}

export interface WorklistTaskDetailResponse {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string;
  step_name: string;
  journey_id: string | null;
  journey_name: string | null;
  task_type: TaskType;
  status: TaskStatus;
  description: string | null;
  navigation_url: string;
  assigned_at: string;
  completed_at: string | null;
}

export interface WorklistTaskListResponse {
  items: WorklistTask[];
  pagination: PaginationMeta;
}

export interface GroupedWorklistResponse {
  clients: ClientWorklistGroup[];
  total_tasks: number;
  total_clients: number;
}

export interface ClientWorklistGroup {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: ProjectWorklistGroup[];
}

export interface ProjectWorklistGroup {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: WorklistTask[];
}

export interface TaskStatusUpdateRequest {
  status: TaskStatus;
}

export interface WorklistFiltersResponse {
  clients: FilterOption[];
  projects: FilterOption[];
  task_types: TaskType[];
}

export interface FilterOption {
  id: string;
  name: string;
}

export interface ClientResponse {
  id: string;
  name: string;
  description: string | null;
  industry: string | null;
  project_count: number;
  created_at: string;
  updated_at: string;
}

export interface ClientListResponse {
  items: ClientResponse[];
  pagination: PaginationMeta;
}

export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name: string;
  owner_id: string;
  status: ProjectStatus;
  created_at: string;
  updated_at: string;
}

export interface ProjectDetailResponse {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name: string;
  owner_id: string;
  owner_name: string;
  status: ProjectStatus;
  member_count: number;
  task_count: number;
  members: ProjectMember[];
  created_at: string;
  updated_at: string;
}

export interface ProjectMember {
  user_id: string;
  name: string;
  email: string;
  role: ProjectRole;
  avatar_url: string | null;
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

export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
}

export interface TaskResponse {
  id: string;
  title: string;
  description: string | null;
  project_id: string;
  project_name: string;
  step_id: string | null;
  step_name: string | null;
  task_type: TaskType;
  status: TaskStatus;
  priority: Priority;
  due_date: string | null;
  created_by: string;
  assignees: TaskAssignee[];
  created_at: string;
  updated_at: string;
}

export interface TaskDetailResponse {
  id: string;
  title: string;
  description: string | null;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
  step_id: string | null;
  step_name: string | null;
  task_type: TaskType;
  status: TaskStatus;
  priority: Priority;
  due_date: string | null;
  created_by: string;
  created_by_name: string;
  assignees: TaskAssignee[];
  created_at: string;
  updated_at: string;
}

export interface TaskAssignee {
  user_id: string;
  name: string;
  email: string;
  avatar_url: string | null;
  assigned_at: string;
}

export interface TaskCreateRequest {
  title: string;
  description?: string | null;
  project_id: string;
  step_id?: string | null;
  task_type: TaskType;
  priority?: Priority;
  due_date?: string | null;
  assignee_ids?: string[] | null;
}

export interface TaskUpdateRequest {
  title?: string;
  description?: string | null;
  step_id?: string | null;
  task_type?: TaskType;
  status?: TaskStatus;
  priority?: Priority;
  due_date?: string | null;
}

export interface TaskListResponse {
  items: TaskResponse[];
  pagination: PaginationMeta;
}

export interface TaskAssignRequest {
  user_id: string;
}

export interface TaskAssignmentResponse {
  id: string;
  task_id: string;
  user_id: string;
  user_name: string;
  assigned_at: string;
}

export interface BulkAssignRequest {
  task_ids: string[];
  user_ids: string[];
}

export interface BulkAssignResponse {
  assignments_created: number;
  assignments: TaskAssignmentResponse[];
}

export interface UserResponse {
  id: string;
  email: string;
  name: string;
  title: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface TeamMemberListResponse {
  items: UserResponse[];
  pagination: PaginationMeta;
}

export interface DashboardStatsResponse {
  pending_tasks: number;
  completed_tasks_today: number;
  overdue_tasks: number;
  active_projects: number;
  tasks_by_type: {
    review: number;
    approval: number;
    input_required: number;
  };
  recent_activity: ActivityItem[];
}

export interface ActivityItem {
  id: string;
  type: ActivityType;
  description: string;
  timestamp: string;
}

export interface MarketplaceItemResponse {
  id: string;
  name: string;
  description: string;
  category: MarketplaceCategory;
  icon_url: string | null;
  is_favorited: boolean;
  usage_count: number;
  created_at: string;
}

export interface MarketplaceItemDetailResponse {
  id: string;
  name: string;
  description: string;
  long_description: string | null;
  category: MarketplaceCategory;
  icon_url: string | null;
  features: string[];
  is_favorited: boolean;
  usage_count: number;
  created_at: string;
}

export interface MarketplaceItemListResponse {
  items: MarketplaceItemResponse[];
  pagination: PaginationMeta;
}

export interface FavoriteResponse {
  id: string;
  item_type: FavoriteType;
  item_id: string;
  item_name: string;
  created_at: string;
}

export interface FavoriteCreateRequest {
  item_type: FavoriteType;
  item_id: string;
}

export interface FavoriteListResponse {
  items: FavoriteResponse[];
  pagination: PaginationMeta;
}

export interface ChatResponse {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  is_archived: boolean;
  last_message_at: string | null;
  message_count: number;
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

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  created_at: string;
}

export interface ChatCreateRequest {
  title?: string | null;
  project_id?: string | null;
  initial_message?: string | null;
}

export interface ChatUpdateRequest {
  title?: string;
}

export interface ChatArchiveRequest {
  is_archived: boolean;
}

export interface ChatMessageCreateRequest {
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

export interface WorklistTasksParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: TaskType;
  status?: TaskStatus;
  sort_by?: SortByWorklist;
  order?: Order;
  page?: number;
  page_size?: number;
  view?: View;
}

export interface GroupedWorklistParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: TaskType;
  clients_per_page?: number;
}