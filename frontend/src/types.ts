export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export const TASK_TYPE_OPTIONS = ['REVIEW', 'APPROVAL', 'INPUT_REQUIRED'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['REVIEW', 'APPROVAL', 'INPUT_REQUIRED', 'COMPLETED'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const PROJECT_STATUS_OPTIONS = ['ACTIVE', 'ON_HOLD', 'COMPLETED', 'ARCHIVED'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const USER_ROLE_OPTIONS = ['ADMIN', 'MANAGER', 'ASSIGNEE', 'VIEWER'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];

export const MARKETPLACE_CATEGORY_OPTIONS = ['AI_STARTER', 'TEMPLATE', 'ACCELERATOR', 'TOOL'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];

export const ENTITY_TYPE_OPTIONS = ['PROJECT', 'MARKETPLACE_ITEM', 'CHAT'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];

export const MESSAGE_ROLE_OPTIONS = ['USER', 'ASSISTANT'] as const;
export type MessageRole = typeof MESSAGE_ROLE_OPTIONS[number];

export const ACTIVITY_TYPE_OPTIONS = ['TASK_CREATED', 'TASK_COMPLETED', 'TASK_ASSIGNED', 'PROJECT_CREATED', 'CHAT_STARTED'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];

export const ASSIGNMENT_ACTION_OPTIONS = ['ASSIGNED', 'UNASSIGNED', 'REASSIGNED'] as const;
export type AssignmentAction = typeof ASSIGNMENT_ACTION_OPTIONS[number];

export const TASK_HISTORY_ACTION_OPTIONS = ['CREATED', 'UPDATED', 'DELETED', 'STATUS_CHANGED', 'ASSIGNED', 'COMPLETED', 'REOPENED'] as const;
export type TaskHistoryAction = typeof TASK_HISTORY_ACTION_OPTIONS[number];

export interface TaskResponse {
  id: string;
  name: string;
  description: string | null;
  task_type: TaskType;
  status: TaskStatus;
  step_id: string;
  step_name: string;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
  assignee_id: string | null;
  assignee_name: string | null;
  priority: Priority;
  due_date: string | null;
  marketplace_item_id: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskListResponse {
  items: TaskResponse[];
  pagination: PaginationMeta;
}

export interface TaskListParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  status?: string;
  task_type?: string;
  assignee_id?: string;
  priority?: string;
  due_date_from?: string;
  due_date_to?: string;
  sort_by?: string;
  order?: string;
  view?: string;
  page?: number;
  page_size?: number;
}

export interface TaskCreateRequest {
  name: string;
  description?: string;
  task_type: TaskType;
  step_id: string;
  assignee_id?: string | null;
  priority?: Priority;
  due_date?: string | null;
  marketplace_item_id?: string | null;
}

export interface TaskUpdateRequest {
  name?: string;
  description?: string;
  task_type?: TaskType;
  assignee_id?: string | null;
  priority?: Priority;
  due_date?: string | null;
  marketplace_item_id?: string | null;
}

export interface TaskCompleteRequest {
  completion_notes?: string | null;
}

export interface UserSummary {
  id: string;
  name: string;
  avatar_url: string | null;
}

export interface StepSummary {
  id: string;
  name: string;
}

export interface ProjectSummary {
  id: string;
  name: string;
  status?: ProjectStatus;
}

export interface ClientSummary {
  id: string;
  name: string;
}

export interface MarketplaceItemSummary {
  id: string;
  name: string;
  category: MarketplaceCategory;
}

export interface AssignmentHistoryEntry {
  id: string;
  action: AssignmentAction;
  from_user?: UserSummary;
  to_user?: UserSummary;
  performed_by?: UserSummary;
  timestamp: string;
}

export interface TaskDetailResponse {
  id: string;
  name: string;
  description: string | null;
  task_type: TaskType;
  status: TaskStatus;
  step: StepSummary;
  project: ProjectSummary;
  client: ClientSummary;
  assignee?: UserSummary;
  priority: Priority;
  due_date: string | null;
  marketplace_item?: MarketplaceItemSummary;
  completion_notes: string | null;
  completed_at: string | null;
  assignment_history: AssignmentHistoryEntry[];
  created_at: string;
  updated_at: string;
}

export interface TaskHistoryEntry {
  id: string;
  action: TaskHistoryAction;
  field: string | null;
  old_value: string | null;
  new_value: string | null;
  performed_by: UserSummary;
  timestamp: string;
}

export interface TaskHistoryListResponse {
  items: TaskHistoryEntry[];
}

export interface ClientTaskGroup {
  id: string;
  name: string;
  project_count: number;
  task_count: number;
  projects: ProjectTaskGroup[];
}

export interface ProjectTaskGroup {
  id: string;
  name: string;
  step_count: number;
  task_count: number;
  tasks: TaskInGroup[];
}

export interface TaskInGroup {
  id: string;
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
}

export interface TaskGroupedResponse {
  clients: ClientTaskGroup[];
  total_tasks: number;
  pagination: PaginationMeta;
}

export interface ClientResponse {
  id: string;
  name: string;
  description: string | null;
  industry: string | null;
  website: string | null;
  project_count?: number;
  created_at: string;
  updated_at: string;
}

export interface ClientListResponse {
  items: ClientResponse[];
  pagination: PaginationMeta;
}

export interface ClientCreateRequest {
  name: string;
  description?: string | null;
  industry?: string | null;
  website?: string | null;
}

export interface ClientUpdateRequest {
  name?: string;
  description?: string | null;
  industry?: string | null;
  website?: string | null;
}

export interface ClientDetailResponse {
  id: string;
  name: string;
  description: string | null;
  industry: string | null;
  website: string | null;
  projects: ProjectSummary[];
  created_at: string;
  updated_at: string;
}

export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name: string;
  status: ProjectStatus;
  start_date: string | null;
  end_date: string | null;
  step_count?: number;
  task_count?: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
}

export interface ProjectCreateRequest {
  name: string;
  description?: string | null;
  client_id: string;
  status?: ProjectStatus;
  start_date?: string | null;
  end_date?: string | null;
}

export interface ProjectUpdateRequest {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
  start_date?: string | null;
  end_date?: string | null;
}

export interface StepResponse {
  id: string;
  name: string;
  description: string | null;
  project_id: string;
  order_index: number;
  task_count?: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectDetailResponse {
  id: string;
  name: string;
  description: string | null;
  client: ClientSummary;
  status: ProjectStatus;
  start_date: string | null;
  end_date: string | null;
  steps: StepResponse[];
  created_at: string;
  updated_at: string;
}

export interface StepListResponse {
  items: StepResponse[];
}

export interface StepCreateRequest {
  name: string;
  description?: string | null;
  order_index?: number;
}

export interface StepUpdateRequest {
  name?: string;
  description?: string | null;
  order_index?: number;
}

export interface StepDetailResponse {
  id: string;
  name: string;
  description: string | null;
  project: ProjectSummary;
  order_index?: number;
  tasks: TaskResponse[];
  created_at: string;
  updated_at: string;
}

export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  title: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface UserListResponse {
  items: UserResponse[];
  pagination: PaginationMeta;
}

export interface MarketplaceItemResponse {
  id: string;
  name: string;
  description: string | null;
  category: MarketplaceCategory;
  icon_url: string | null;
  tags?: string[];
  created_at: string;
}

export interface MarketplaceListResponse {
  items: MarketplaceItemResponse[];
  pagination: PaginationMeta;
}

export interface FavoriteResponse {
  id: string;
  entity_type: EntityType;
  entity_id: string;
  entity_name?: string;
  created_at: string;
}

export interface FavoriteListResponse {
  items: FavoriteResponse[];
  pagination: PaginationMeta;
}

export interface FavoriteCreateRequest {
  entity_type: EntityType;
  entity_id: string;
}

export interface ChatResponse {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  is_archived: boolean;
  message_count?: number;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatListResponse {
  items: ChatResponse[];
  pagination: PaginationMeta;
}

export interface ChatCreateRequest {
  title?: string | null;
  project_id?: string | null;
  initial_message?: string | null;
}

export interface ChatUpdateRequest {
  title?: string;
  is_archived?: boolean;
}

export interface MessageResponse {
  id: string;
  role: MessageRole;
  content: string;
  agent: string | null;
  created_at: string;
}

export interface ChatDetailResponse {
  id: string;
  title: string;
  project?: ProjectSummary;
  messages: MessageResponse[];
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface MessageCreateRequest {
  content: string;
  agent?: string;
}

export interface DashboardStatsResponse {
  total_tasks: number;
  tasks_by_status: {
    review?: number;
    approval?: number;
    input_required?: number;
    completed?: number;
  };
  tasks_by_priority: {
    low?: number;
    medium?: number;
    high?: number;
    urgent?: number;
  };
  overdue_tasks: number;
  recent_completions: number;
  active_projects?: number;
  total_clients?: number;
}

export interface ActivityEntry {
  id: string;
  type: ActivityType;
  description: string;
  entity_id: string;
  entity_type?: string;
  performed_by?: UserSummary;
  timestamp: string;
}

export interface ActivityListResponse {
  items: ActivityEntry[];
}