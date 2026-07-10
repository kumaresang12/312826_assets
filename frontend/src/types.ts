export const TASK_STATUS_OPTIONS = ['pending', 'input_required', 'in_review', 'approval', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface WorklistItemResponse {
  id: string;
  task_name: string;
  task_status: TaskStatus;
  step_name: string;
  step_id?: string;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
  can_complete?: boolean;
  created_at: string;
  completed_at: string | null;
}
export interface WorklistResponse {
  items: WorklistItemResponse[];
  pagination: PaginationMeta;
}
export interface WorklistListParams {
  search?: string;
  status?: TaskStatus;
  client_id?: string;
  project_id?: string;
  sort_by?: 'client' | 'project' | 'step' | 'task' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface UserProfileResponse {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url: string | null;
  created_at: string;
  last_login: string | null;
}
export interface UserProfileUpdateRequest {
  name?: string;
  avatar_url?: string | null;
}
export interface ProjectSummaryResponse {
  id: string;
  name: string;
  client_name: string;
  is_favorite?: boolean;
  last_accessed_at: string | null;
}
export interface ChatSummaryResponse {
  id: string;
  title: string | null;
  is_archived: boolean;
  last_message_preview: string | null;
  updated_at: string;
}
export interface ChatCreateRequest {
  title?: string | null;
  initial_message?: string | null;
}
export interface ChatResponse {
  id: string;
  title: string | null;
  is_archived: boolean;
  message_count?: number;
  created_at: string;
  updated_at: string;
}
export interface ChatListResponse {
  items: ChatResponse[];
  pagination: PaginationMeta;
}
export interface TaskDetailResponse {
  id: string;
  name: string;
  status: TaskStatus;
  description: string | null;
  step: { id: string; name: string; order: number };
  project: { id: string; name: string };
  client: { id: string; name: string };
  assigned_to: { id: string; name: string; role: string };
  can_complete: boolean;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}