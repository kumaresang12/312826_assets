/**
 * TypeScript interfaces matching OpenAPI schemas.
 */

export type ProjectStatus = 'planning' | 'on_track' | 'at_risk' | 'completed';

export type NotificationType =
  | 'project_created'
  | 'project_updated'
  | 'project_deleted'
  | 'member_added'
  | 'member_removed';

export interface MemberSummary {
  id: string;
  name: string;
  initials: string;
  avatar_url: string | null;
}

export interface MemberResponse {
  id: string;
  name: string;
  email: string;
  initials: string;
  avatar_url: string | null;
  assigned_at: string;
  assigned_by: string | null;
}

export interface MemberListResponse {
  items: MemberResponse[];
}

export interface TaskSummary {
  total: number;
  completed: number;
  in_progress: number;
  overdue: number;
}

export interface ProjectSummary {
  id: string;
  name: string;
  status: ProjectStatus;
  due_date: string | null;
  members: MemberSummary[];
  tasks_completed: number;
  tasks_total: number;
  progress: number;
  created_at: string;
  updated_at: string;
}

export interface PaginationInfo {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface ProjectListResponse {
  items: ProjectSummary[];
  pagination: PaginationInfo;
}

export interface ProjectDetailResponse {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  due_date: string | null;
  members: MemberResponse[];
  task_summary: TaskSummary;
  progress: number;
  created_at: string;
  updated_at: string;
  created_by: string | null;
}

export interface ProjectCreateRequest {
  name: string;
  description?: string | null;
  status: ProjectStatus;
  due_date?: string | null;
  member_ids?: string[];
}

export interface ProjectUpdateRequest {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
  due_date?: string | null;
  member_ids?: string[];
}

export interface AddMemberRequest {
  user_id: string;
}

export interface UserSummary {
  id: string;
  name: string;
  email: string;
  initials: string;
  avatar_url: string | null;
}

export interface UserListResponse {
  items: UserSummary[];
}

export interface NotificationResponse {
  id: string;
  type: NotificationType;
  message: string;
  is_read: boolean;
  related_project_id: string | null;
  created_at: string;
}

export interface NotificationListResponse {
  items: NotificationResponse[];
  unread_count: number;
}

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface HealthResponse {
  status: string;
}
