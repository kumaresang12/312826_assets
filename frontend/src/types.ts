export const CLIENT_STATUS_OPTIONS = ['active', 'inactive', 'archived'] as const;
export type ClientStatus = typeof CLIENT_STATUS_OPTIONS[number];

export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'on_hold', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const STEP_STATUS_OPTIONS = ['pending', 'in_progress', 'completed'] as const;
export type StepStatus = typeof STEP_STATUS_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['review', 'approval', 'input_required', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];

export const USER_ROLE_OPTIONS = ['admin', 'project_manager', 'team_member', 'client', 'stakeholder'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];

export const TEMPLATE_CATEGORY_OPTIONS = ['project', 'task', 'workflow', 'integration'] as const;
export type TemplateCategory = typeof TEMPLATE_CATEGORY_OPTIONS[number];

export const FAVORITE_TYPE_OPTIONS = ['project', 'task', 'template'] as const;
export type FavoriteType = typeof FAVORITE_TYPE_OPTIONS[number];

export const CHAT_AGENT_TYPE_OPTIONS = ['auto', 'reinvent', 'analyze', 'create'] as const;
export type ChatAgentType = typeof CHAT_AGENT_TYPE_OPTIONS[number];

export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'task_completed', 'comment_added', 'mention', 'due_date_reminder'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];

export const ACTIVITY_ACTION_TYPE_OPTIONS = ['created', 'updated', 'status_changed', 'assigned', 'commented', 'attachment_added', 'completed', 'reopened'] as const;
export type ActivityActionType = typeof ACTIVITY_ACTION_TYPE_OPTIONS[number];

export interface Client {
  id: string;
  name: string;
  status: ClientStatus;
  project_count: number;
  task_count: number;
  created_at: string;
  updated_at: string;
}

export interface ClientCreate {
  name: string;
  status?: ClientStatus;
}

export interface ClientUpdate {
  name?: string;
  status?: ClientStatus;
}

export interface ClientListResponse {
  items: Client[];
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name: string;
  color: string;
  status: ProjectStatus;
  owner_id: string | null;
  step_count: number;
  task_count: number;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreate {
  name: string;
  description?: string | null;
  client_id: string;
  color?: string;
  status?: ProjectStatus;
  owner_id?: string | null;
  due_date?: string | null;
}

export interface ProjectUpdate {
  name?: string;
  description?: string | null;
  color?: string;
  status?: ProjectStatus;
  owner_id?: string | null;
  due_date?: string | null;
}

export interface ProjectListResponse {
  items: Project[];
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface ProjectSearchResult {
  id: string;
  name: string;
  client_name: string;
}

export interface Step {
  id: string;
  name: string;
  description: string | null;
  project_id: string;
  project_name: string;
  order: number;
  status: StepStatus;
  task_count: number;
  created_at: string;
  updated_at: string;
}

export interface StepCreate {
  name: string;
  description?: string | null;
  project_id: string;
  order?: number;
  status?: StepStatus;
}

export interface StepUpdate {
  name?: string;
  description?: string | null;
  order?: number;
  status?: StepStatus;
}

export interface StepListResponse {
  items: Step[];
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  step_id: string;
  step_name: string;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigned_to: string | null;
  assignee_name: string | null;
  created_by: string;
  due_date: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskCreate {
  title: string;
  description?: string | null;
  step_id: string;
  status: TaskStatus;
  priority?: TaskPriority;
  assigned_to?: string | null;
  due_date?: string | null;
}

export interface TaskUpdate {
  title?: string;
  description?: string | null;
  step_id?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assigned_to?: string | null;
  due_date?: string | null;
}

export interface TaskListResponse {
  items: Task[];
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface TaskListParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  step_id?: string;
  assigned_to?: string;
  status?: string;
  priority?: string;
  due_date_from?: string;
  due_date_to?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  view?: 'flat' | 'grouped';
  page?: number;
  page_size?: number;
}

export interface Comment {
  id: string;
  task_id: string;
  author_id: string;
  author_name: string;
  author_avatar: string | null;
  text: string;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
}

export interface CommentCreate {
  text: string;
}

export interface Attachment {
  id: string;
  task_id: string;
  file_name: string;
  file_path: string;
  file_size: number;
  mime_type: string;
  uploaded_by: string;
  uploader_name: string;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  task_id: string | null;
  action_type: ActivityActionType;
  actor_id: string;
  actor_name: string;
  metadata: Record<string, unknown> | null;
  timestamp: string;
}

export interface TaskDetail {
  id: string;
  title: string;
  description: string | null;
  step_id: string;
  step_name: string;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigned_to: string | null;
  assignee_name: string | null;
  created_by: string;
  creator_name: string;
  due_date: string | null;
  completed_at: string | null;
  comments: Comment[];
  attachments: Attachment[];
  activity_logs: ActivityLog[];
  created_at: string;
  updated_at: string;
}

export interface TaskAssignment {
  assigned_to: string;
}

export interface ClientGroup {
  id: string;
  name: string;
  project_count: number;
  task_count: number;
  projects: ProjectGroup[];
}

export interface ProjectGroup {
  id: string;
  name: string;
  step_count: number;
  task_count: number;
  tasks: TaskInGroup[];
}

export interface TaskInGroup {
  id: string;
  step_name: string;
  task_name: string;
  status: TaskStatus;
}

export interface GroupedTasksResponse {
  clients: ClientGroup[];
  total_tasks: number;
  total_clients: number;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  title: string | null;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserUpdate {
  name?: string;
  title?: string | null;
  avatar_url?: string | null;
}

export interface UserListResponse {
  items: User[];
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface DashboardStats {
  total_tasks: number;
  tasks_pending_review: number;
  tasks_pending_approval: number;
  tasks_input_required: number;
  tasks_completed_today: number;
  tasks_overdue: number;
  active_projects: number;
  active_clients: number;
}

export interface Template {
  id: string;
  name: string;
  description: string | null;
  category: TemplateCategory;
  icon: string | null;
  usage_count: number;
  is_featured: boolean;
  configuration: Record<string, unknown>;
  created_at: string;
}

export interface TemplateListResponse {
  items: Template[];
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface UseTemplateRequest {
  name: string;
  client_id?: string | null;
  project_id?: string | null;
}

export interface UseTemplateResponse {
  resource_type: 'project' | 'task' | 'workflow';
  resource_id: string;
  name: string;
}

export interface Favorite {
  id: string;
  user_id: string;
  resource_type: FavoriteType;
  resource_id: string;
  resource_name: string;
  created_at: string;
}

export interface FavoriteCreate {
  resource_type: FavoriteType;
  resource_id: string;
}

export interface Chat {
  id: string;
  title: string;
  user_id: string;
  agent_type: ChatAgentType;
  is_archived: boolean;
  message_count: number;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatCreate {
  title?: string;
  agent_type?: ChatAgentType;
}

export interface ChatUpdate {
  title?: string;
}

export interface ChatMessage {
  id: string;
  chat_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export interface ChatDetail {
  id: string;
  title: string;
  user_id: string;
  agent_type: ChatAgentType;
  is_archived: boolean;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
}

export interface ChatListResponse {
  items: Chat[];
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface ChatMessageCreate {
  content: string;
}

export interface ChatMessageResponse {
  user_message: ChatMessage;
  assistant_message: ChatMessage;
}

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  resource_type: string | null;
  resource_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface NotificationListResponse {
  items: Notification[];
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
  unread_count: number;
}