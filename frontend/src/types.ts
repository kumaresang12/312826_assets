export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface WorklistTask {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string;
  step_name: string;
  task_type: 'Review' | 'Approval' | 'Input Required';
  status: 'pending' | 'completed';
  assigned_at: string;
  completed_at: string | null;
}

export interface WorklistTaskDetail {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  project_description: string;
  step_id: string;
  step_name: string;
  step_description: string;
  journey_id: string;
  journey_name: string;
  task_type: 'Review' | 'Approval' | 'Input Required';
  status: 'pending' | 'completed';
  instructions: string | null;
  assigned_at: string;
  completed_at: string | null;
  created_at: string;
}

export interface WorklistResponse {
  items: WorklistTask[];
  pagination: PaginationMeta;
}

export interface ProjectGroup {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: WorklistTask[];
}

export interface ClientGroup {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: ProjectGroup[];
}

export interface WorklistGroupedResponse {
  clients: ClientGroup[];
  total_tasks: number;
  total_clients: number;
}

export interface TaskCompletionRequest {
  completed: boolean;
}

export interface AssigneeInfo {
  user_id: string;
  name: string;
  email: string;
  avatar_url: string | null;
}

export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];

export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'cancelled'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export interface Task {
  id: string;
  title: string;
  description: string | null;
  project_id: string;
  project_name: string;
  step_id: string | null;
  step_name: string | null;
  task_type: TaskType;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string | null;
  created_by: string;
  created_by_name: string;
  assignees: AssigneeInfo[];
  created_at: string;
  updated_at: string;
}

export interface TaskCreateRequest {
  title: string;
  description?: string | null;
  project_id: string;
  step_id?: string | null;
  task_type: TaskType;
  priority?: TaskPriority;
  due_date?: string | null;
  assignee_ids?: string[];
}

export interface TaskUpdateRequest {
  title?: string;
  description?: string | null;
  step_id?: string | null;
  task_type?: TaskType;
  priority?: TaskPriority;
  status?: TaskStatus;
  due_date?: string | null;
}

export interface TaskListResponse {
  items: Task[];
  pagination: PaginationMeta;
}

export interface TaskAssignment {
  id: string;
  task_id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  user_avatar_url: string | null;
  assigned_at: string;
}

export interface TaskAssignRequest {
  user_id: string;
}

export interface BulkAssignRequest {
  task_ids: string[];
  user_ids: string[];
}

export interface BulkAssignResponse {
  assigned_count: number;
  skipped_count: number;
  assignments: TaskAssignment[];
}

export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'on_hold', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export interface Project {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name: string;
  owner_id: string;
  owner_name: string;
  status: ProjectStatus;
  task_count: number;
  member_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreateRequest {
  name: string;
  description?: string | null;
  client_id: string;
  status?: ProjectStatus;
}

export interface ProjectUpdateRequest {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
}

export interface ProjectListResponse {
  items: Project[];
  pagination: PaginationMeta;
}

export interface Client {
  id: string;
  name: string;
  industry: string | null;
  project_count: number;
  created_at: string;
}

export interface ClientListResponse {
  items: Client[];
  pagination: PaginationMeta;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface TeamMember {
  id: string;
  email: string;
  name: string;
  role: string | null;
  avatar_url: string | null;
  assigned_task_count: number;
}

export interface TeamMemberListResponse {
  items: TeamMember[];
  pagination: PaginationMeta;
}

export interface DashboardStats {
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  overdue_tasks: number;
  total_projects: number;
  active_projects: number;
  total_clients: number;
  tasks_by_type: Record<string, number>;
  tasks_by_priority: Record<string, number>;
}

export const ACTIVITY_TYPE_OPTIONS = ['task_created', 'task_completed', 'task_assigned', 'project_created', 'comment_added'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];

export const ENTITY_TYPE_OPTIONS = ['task', 'project', 'comment'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];

export interface ActivityItem {
  id: string;
  type: ActivityType;
  description: string;
  entity_type: EntityType;
  entity_id: string;
  actor_name: string;
  actor_avatar_url: string | null;
  created_at: string;
}

export const MARKETPLACE_CATEGORY_OPTIONS = ['ai_starter', 'template', 'integration', 'tool'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];

export interface MarketplaceItem {
  id: string;
  name: string;
  description: string;
  category: MarketplaceCategory;
  icon_url: string | null;
  is_featured: boolean;
  usage_count: number;
  tags: string[];
  created_at: string;
}

export interface MarketplaceListResponse {
  items: MarketplaceItem[];
  pagination: PaginationMeta;
}

export const FAVORITE_TYPE_OPTIONS = ['project', 'chat', 'marketplace_item'] as const;
export type FavoriteType = typeof FAVORITE_TYPE_OPTIONS[number];

export interface Favorite {
  id: string;
  user_id: string;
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
  items: Favorite[];
  pagination: PaginationMeta;
}

export const CHAT_MESSAGE_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatMessageRole = typeof CHAT_MESSAGE_ROLE_OPTIONS[number];

export interface ChatMessage {
  id: string;
  role: ChatMessageRole;
  content: string;
  created_at: string;
}

export interface Chat {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  is_archived: boolean;
  message_count: number;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatDetail {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  is_archived: boolean;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
}

export interface ChatCreateRequest {
  title?: string;
  project_id?: string | null;
}

export interface ChatArchiveRequest {
  archived: boolean;
}

export interface ChatListResponse {
  items: Chat[];
  pagination: PaginationMeta;
}

export interface FilterOptionClient {
  id: string;
  name: string;
}

export interface FilterOptionProject {
  id: string;
  name: string;
  client_id: string;
}

export interface FilterOptions {
  clients: FilterOptionClient[];
  projects: FilterOptionProject[];
  task_types: string[];
}

export interface WorklistListParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: 'Review' | 'Approval' | 'Input Required';
  status?: 'pending' | 'completed';
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
  view?: 'flat' | 'grouped';
}