export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'input_required' | 'approval';
export type TaskType = 'review' | 'approval' | 'input_required';
export type ProjectStatus = 'active' | 'completed' | 'archived';
export type MessageRole = 'user' | 'assistant';
export type ActivityType = 'task_completed' | 'task_assigned' | 'project_created' | 'chat_started' | 'status_changed';
export type EntityType = 'task' | 'project' | 'chat';
export type NotificationType = 'task_assigned' | 'task_completed' | 'task_overdue' | 'project_update' | 'chat_mention';
export type MarketplaceCategory = 'template' | 'accelerator' | 'tool' | 'integration';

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
  step_phase: string | null;
  task_name: string;
  task_type: TaskType;
  status: TaskStatus;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorklistResponse {
  tasks: WorklistTask[];
  pagination: PaginationMeta;
}

export interface FilterOption {
  id: string;
  name: string;
}

export interface ProjectFilterOption {
  id: string;
  name: string;
  client_id: string;
}

export interface WorklistFiltersResponse {
  clients: FilterOption[];
  projects: ProjectFilterOption[];
  statuses: TaskStatus[];
  task_types: TaskType[];
}

export interface TaskStatusUpdateRequest {
  status: TaskStatus;
}

export interface TaskResponse {
  id: string;
  step_id: string;
  assigned_to: string;
  name: string;
  description: string | null;
  task_type: TaskType;
  status: TaskStatus;
  due_date: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskDetailResponse {
  id: string;
  step_id: string;
  step_name: string;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
  assigned_to: string;
  assigned_to_name: string;
  name: string;
  description: string | null;
  task_type: TaskType;
  status: TaskStatus;
  due_date: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserProfileResponse {
  id: string;
  tenant_id: string;
  email: string;
  name: string;
  role: string;
  avatar_url: string | null;
  unread_notification_count: number;
  created_at: string;
  updated_at: string;
}

export interface ChatSummaryResponse {
  id: string;
  title: string | null;
  last_message_preview: string | null;
  updated_at: string;
}

export interface RecentChatsResponse {
  chats: ChatSummaryResponse[];
}

export interface ProjectResponse {
  id: string;
  client_id: string;
  client_name: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  task_count: number;
  completed_task_count: number;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProjectListResponse {
  projects: ProjectResponse[];
  pagination: PaginationMeta;
}
