export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface User {
  id: string;
  email: string;
  name: string;
  avatar_url: string | null;
  role: string;
  created_at: string;
}

export interface TeamMember {
  id: string;
  email: string;
  name: string;
  avatar_url: string | null;
  role: string;
}

export interface TeamMemberListResponse {
  items: TeamMember[];
  pagination: PaginationMeta;
}

export interface Client {
  id: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  project_count: number;
  created_at: string;
  updated_at: string;
}

export interface ClientListResponse {
  items: Client[];
  pagination: PaginationMeta;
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
  status: ProjectStatus;
  task_count: number;
  step_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectDetail {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client: Client;
  owner_id: string;
  owner: TeamMember;
  status: ProjectStatus;
  steps: Step[];
  members: ProjectMember[];
  task_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectMember {
  id: string;
  user_id: string;
  user: TeamMember;
  role: 'owner' | 'member' | 'viewer';
  joined_at: string;
}

export interface ProjectCreateRequest {
  name: string;
  description?: string;
  client_id: string;
  status?: ProjectStatus;
}

export interface ProjectUpdateRequest {
  name?: string;
  description?: string;
  status?: ProjectStatus;
}

export interface ProjectListResponse {
  items: Project[];
  pagination: PaginationMeta;
}

export interface Step {
  id: string;
  name: string;
  project_id: string;
  journey_id: string | null;
  order: number;
  task_count: number;
  created_at: string;
}

export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['pending', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];

export interface Task {
  id: string;
  title: string;
  description: string | null;
  project_id: string;
  step_id: string | null;
  created_by: string;
  task_type: TaskType;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskDetail {
  id: string;
  title: string;
  description: string | null;
  project_id: string;
  project: Project;
  step_id: string | null;
  step: Step;
  created_by: string;
  creator: TeamMember;
  task_type: TaskType;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string | null;
  assignees: TaskAssignee[];
  created_at: string;
  updated_at: string;
}

export interface TaskAssignee {
  id: string;
  user_id: string;
  user: TeamMember;
  assigned_at: string;
}

export interface TaskCreateRequest {
  title: string;
  description?: string;
  project_id: string;
  step_id?: string;
  task_type: TaskType;
  priority?: TaskPriority;
  due_date?: string;
  assignee_ids?: string[];
}

export interface TaskUpdateRequest {
  title?: string;
  description?: string;
  step_id?: string;
  task_type?: TaskType;
  priority?: TaskPriority;
  status?: TaskStatus;
  due_date?: string;
}

export interface TaskListResponse {
  items: Task[];
  pagination: PaginationMeta;
}

export interface TaskAssignmentsResponse {
  task_id: string;
  assignees: TaskAssignee[];
}

export interface TaskAssignmentUpdateRequest {
  user_ids: string[];
}

export interface BulkAssignRequest {
  task_ids: string[];
  user_ids: string[];
}

export interface BulkAssignResponse {
  assigned_count: number;
  task_ids: string[];
  user_ids: string[];
}

export interface WorklistTask {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string | null;
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
  assigned_at: string;
}

export interface WorklistTaskDetail {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string | null;
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
  description: string | null;
  navigation_url: string;
  assigned_at: string;
}

export interface TaskCompletionRequest {
  completed: boolean;
}

export interface WorklistResponse {
  items: WorklistTask[];
  pagination: PaginationMeta;
}

export interface GroupedWorklistClient {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: GroupedWorklistProject[];
}

export interface GroupedWorklistProject {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: GroupedWorklistTask[];
}

export interface GroupedWorklistTask {
  id: string;
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
}

export interface GroupedWorklistResponse {
  clients: GroupedWorklistClient[];
  total_tasks: number;
  total_clients: number;
}

export interface WorklistFilterOption {
  id: string;
  name: string;
}

export interface WorklistFilterOptions {
  clients: WorklistFilterOption[];
  projects: WorklistFilterOption[];
  task_types: TaskType[];
}

export interface DashboardResponse {
  pending_tasks_count: number;
  completed_tasks_today: number;
  active_projects_count: number;
  overdue_tasks_count: number;
  recent_activity: ActivityItem[];
  tasks_by_type: {
    Review: number;
    Approval: number;
    'Input Required': number;
  };
}

export interface ActivityItem {
  id: string;
  type: 'task_assigned' | 'task_completed' | 'project_created' | 'chat_created';
  title: string;
  description: string;
  timestamp: string;
}

export const MARKETPLACE_CATEGORY_OPTIONS = ['templates', 'integrations', 'starters', 'tools'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];

export interface MarketplaceItem {
  id: string;
  name: string;
  description: string;
  category: MarketplaceCategory;
  icon_url: string | null;
  popularity_score: number;
  created_at: string;
}

export interface MarketplaceItemDetail {
  id: string;
  name: string;
  description: string;
  long_description: string;
  category: MarketplaceCategory;
  icon_url: string | null;
  screenshots: string[];
  features: string[];
  popularity_score: number;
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

export const CHAT_STATUS_OPTIONS = ['active', 'archived'] as const;
export type ChatStatus = typeof CHAT_STATUS_OPTIONS[number];

export interface Chat {
  id: string;
  title: string;
  user_id: string;
  project_id: string | null;
  status: ChatStatus;
  message_count: number;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatDetail {
  id: string;
  title: string;
  user_id: string;
  project_id: string | null;
  project: Project;
  status: ChatStatus;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  chat_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export interface ChatCreateRequest {
  title?: string;
  project_id?: string;
  initial_message?: string;
}

export interface ChatUpdateRequest {
  title?: string;
  status?: ChatStatus;
}

export interface ChatMessageRequest {
  content: string;
  agent?: string;
}

export interface ChatMessageResponse {
  user_message: ChatMessage;
  assistant_message: ChatMessage;
}

export interface ChatListResponse {
  items: Chat[];
  pagination: PaginationMeta;
}

export interface RecentChatsResponse {
  chats: Chat[];
}

export interface SidebarDataResponse {
  user: User;
  recent_projects: Project[];
  recent_chats: Chat[];
  worklist_count: number;
  favorites_count: number;
}

export interface WorklistListParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: TaskType;
  status?: TaskStatus;
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
  view?: 'flat' | 'grouped';
}

export interface GroupedWorklistListParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: TaskType;
  clients_per_page?: number;
}