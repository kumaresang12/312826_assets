import type {
  UserResponse, UserCreateRequest, UserUpdateRequest, UserListResponse, UserListParams,
  TeamResponse, TeamCreateRequest, TeamUpdateRequest, TeamListResponse, TeamListParams,
  TeamMemberResponse, TeamMemberListResponse, TeamMemberAddRequest,
  ProjectResponse, ProjectCreateRequest, ProjectUpdateRequest, ProjectListResponse, ProjectListParams,
  TaskResponse, TaskDetailResponse, TaskCreateRequest, TaskUpdateRequest, TaskListResponse, TaskListParams,
  TaskAssignmentResponse, TaskAssignmentCreateRequest, TaskAssignmentListResponse,
  TaskCommentResponse, TaskCommentCreateRequest, TaskCommentUpdateRequest, TaskCommentListResponse,
  TaskAttachmentResponse, TaskAttachmentCreateRequest, TaskAttachmentListResponse,
  TaskWatcherResponse, TaskWatcherAddRequest, TaskWatcherListResponse,
  TaskDependencyResponse, TaskDependencyCreateRequest, TaskDependencyListResponse,
  TaskActivityListResponse,
  WorklistResponse, WorklistParams,
  DashboardStatsResponse, DashboardStatsParams,
  MarketplaceItemResponse, MarketplaceItemCreateRequest, MarketplaceItemUpdateRequest, MarketplaceItemListResponse, MarketplaceItemListParams,
  NotificationResponse, NotificationListResponse, NotificationListParams,
  TestEmailRequest
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers }
  });
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}

function buildParams<T extends object>(params: T): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) v.forEach(item => q.append(k, String(item)));
    else q.set(k, String(v));
  });
  return q.toString();
}

export async function health_check(): Promise<{ status: string }> {
  return request(`${BASE}/api/v1/health`);
}

export async function list_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = buildParams(params);
  return request(`${BASE}/api/v1/users${q ? `?${q}` : ''}`);
}

export async function create_user(data: UserCreateRequest): Promise<UserResponse> {
  return request(`${BASE}/api/v1/users`, { method: 'POST', body: JSON.stringify(data) });
}

export async function get_user(user_id: string): Promise<UserResponse> {
  return request(`${BASE}/api/v1/users/${user_id}`);
}

export async function update_user(user_id: string, data: UserUpdateRequest): Promise<UserResponse> {
  return request(`${BASE}/api/v1/users/${user_id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function delete_user(user_id: string): Promise<void> {
  return request(`${BASE}/api/v1/users/${user_id}`, { method: 'DELETE' });
}

export async function list_teams(params: TeamListParams = {}): Promise<TeamListResponse> {
  const q = buildParams(params);
  return request(`${BASE}/api/v1/teams${q ? `?${q}` : ''}`);
}

export async function create_team(data: TeamCreateRequest): Promise<TeamResponse> {
  return request(`${BASE}/api/v1/teams`, { method: 'POST', body: JSON.stringify(data) });
}

export async function get_team(team_id: string): Promise<TeamResponse> {
  return request(`${BASE}/api/v1/teams/${team_id}`);
}

export async function update_team(team_id: string, data: TeamUpdateRequest): Promise<TeamResponse> {
  return request(`${BASE}/api/v1/teams/${team_id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function delete_team(team_id: string): Promise<void> {
  return request(`${BASE}/api/v1/teams/${team_id}`, { method: 'DELETE' });
}

export async function list_team_members(team_id: string): Promise<TeamMemberListResponse> {
  return request(`${BASE}/api/v1/teams/${team_id}/members`);
}

export async function add_team_member(team_id: string, data: TeamMemberAddRequest): Promise<TeamMemberResponse> {
  return request(`${BASE}/api/v1/teams/${team_id}/members`, { method: 'POST', body: JSON.stringify(data) });
}

export async function remove_team_member(team_id: string, user_id: string): Promise<void> {
  return request(`${BASE}/api/v1/teams/${team_id}/members/${user_id}`, { method: 'DELETE' });
}

export async function list_projects(params: ProjectListParams = {}): Promise<ProjectListResponse> {
  const q = buildParams(params);
  return request(`${BASE}/api/v1/projects${q ? `?${q}` : ''}`);
}

export async function create_project(data: ProjectCreateRequest): Promise<ProjectResponse> {
  return request(`${BASE}/api/v1/projects`, { method: 'POST', body: JSON.stringify(data) });
}

export async function get_project(project_id: string): Promise<ProjectResponse> {
  return request(`${BASE}/api/v1/projects/${project_id}`);
}

export async function update_project(project_id: string, data: ProjectUpdateRequest): Promise<ProjectResponse> {
  return request(`${BASE}/api/v1/projects/${project_id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function delete_project(project_id: string): Promise<void> {
  return request(`${BASE}/api/v1/projects/${project_id}`, { method: 'DELETE' });
}

export async function list_tasks(params: TaskListParams = {}): Promise<TaskListResponse> {
  const q = buildParams(params);
  return request(`${BASE}/api/v1/tasks${q ? `?${q}` : ''}`);
}

export async function create_task(data: TaskCreateRequest): Promise<TaskResponse> {
  return request(`${BASE}/api/v1/tasks`, { method: 'POST', body: JSON.stringify(data) });
}

export async function get_task(task_id: string): Promise<TaskDetailResponse> {
  return request(`${BASE}/api/v1/tasks/${task_id}`);
}

export async function update_task(task_id: string, data: TaskUpdateRequest): Promise<TaskResponse> {
  return request(`${BASE}/api/v1/tasks/${task_id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function delete_task(task_id: string): Promise<void> {
  return request(`${BASE}/api/v1/tasks/${task_id}`, { method: 'DELETE' });
}

export async function list_task_assignments(task_id: string): Promise<TaskAssignmentListResponse> {
  return request(`${BASE}/api/v1/tasks/${task_id}/assignments`);
}

export async function create_task_assignment(task_id: string, data: TaskAssignmentCreateRequest): Promise<TaskAssignmentResponse> {
  return request(`${BASE}/api/v1/tasks/${task_id}/assignments`, { method: 'POST', body: JSON.stringify(data) });
}

export async function delete_task_assignment(task_id: string, assignment_id: string): Promise<void> {
  return request(`${BASE}/api/v1/tasks/${task_id}/assignments/${assignment_id}`, { method: 'DELETE' });
}

export async function list_task_comments(task_id: string, page = 1, page_size = 20): Promise<TaskCommentListResponse> {
  return request(`${BASE}/api/v1/tasks/${task_id}/comments?page=${page}&page_size=${page_size}`);
}

export async function create_task_comment(task_id: string, data: TaskCommentCreateRequest): Promise<TaskCommentResponse> {
  return request(`${BASE}/api/v1/tasks/${task_id}/comments`, { method: 'POST', body: JSON.stringify(data) });
}

export async function update_task_comment(task_id: string, comment_id: string, data: TaskCommentUpdateRequest): Promise<TaskCommentResponse> {
  return request(`${BASE}/api/v1/tasks/${task_id}/comments/${comment_id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function delete_task_comment(task_id: string, comment_id: string): Promise<void> {
  return request(`${BASE}/api/v1/tasks/${task_id}/comments/${comment_id}`, { method: 'DELETE' });
}

export async function list_task_attachments(task_id: string): Promise<TaskAttachmentListResponse> {
  return request(`${BASE}/api/v1/tasks/${task_id}/attachments`);
}

export async function create_task_attachment(task_id: string, data: TaskAttachmentCreateRequest): Promise<TaskAttachmentResponse> {
  return request(`${BASE}/api/v1/tasks/${task_id}/attachments`, { method: 'POST', body: JSON.stringify(data) });
}

export async function delete_task_attachment(task_id: string, attachment_id: string): Promise<void> {
  return request(`${BASE}/api/v1/tasks/${task_id}/attachments/${attachment_id}`, { method: 'DELETE' });
}

export async function list_task_watchers(task_id: string): Promise<TaskWatcherListResponse> {
  return request(`${BASE}/api/v1/tasks/${task_id}/watchers`);
}

export async function add_task_watcher(task_id: string, data: TaskWatcherAddRequest): Promise<TaskWatcherResponse> {
  return request(`${BASE}/api/v1/tasks/${task_id}/watchers`, { method: 'POST', body: JSON.stringify(data) });
}

export async function remove_task_watcher(task_id: string, watcher_id: string): Promise<void> {
  return request(`${BASE}/api/v1/tasks/${task_id}/watchers/${watcher_id}`, { method: 'DELETE' });
}

export async function list_task_dependencies(task_id: string): Promise<TaskDependencyListResponse> {
  return request(`${BASE}/api/v1/tasks/${task_id}/dependencies`);
}

export async function create_task_dependency(task_id: string, data: TaskDependencyCreateRequest): Promise<TaskDependencyResponse> {
  return request(`${BASE}/api/v1/tasks/${task_id}/dependencies`, { method: 'POST', body: JSON.stringify(data) });
}

export async function delete_task_dependency(task_id: string, dependency_id: string): Promise<void> {
  return request(`${BASE}/api/v1/tasks/${task_id}/dependencies/${dependency_id}`, { method: 'DELETE' });
}

export async function list_task_activity(task_id: string, page = 1, page_size = 20): Promise<TaskActivityListResponse> {
  return request(`${BASE}/api/v1/tasks/${task_id}/activity?page=${page}&page_size=${page_size}`);
}

export async function get_my_worklist(params: WorklistParams): Promise<WorklistResponse> {
  const q = buildParams(params);
  return request(`${BASE}/api/v1/worklist/my-tasks${q ? `?${q}` : ''}`);
}

export async function get_team_worklist(params: WorklistParams): Promise<WorklistResponse> {
  const q = buildParams(params);
  return request(`${BASE}/api/v1/worklist/team${q ? `?${q}` : ''}`);
}

export async function get_project_worklist(params: WorklistParams): Promise<WorklistResponse> {
  const q = buildParams(params);
  return request(`${BASE}/api/v1/worklist/project${q ? `?${q}` : ''}`);
}

export async function get_dashboard_stats(params: DashboardStatsParams = {}): Promise<DashboardStatsResponse> {
  const q = buildParams(params);
  return request(`${BASE}/api/v1/dashboard/stats${q ? `?${q}` : ''}`);
}

export async function list_marketplace_items(params: MarketplaceItemListParams = {}): Promise<MarketplaceItemListResponse> {
  const q = buildParams(params);
  return request(`${BASE}/api/v1/marketplace/items${q ? `?${q}` : ''}`);
}

export async function create_marketplace_item(data: MarketplaceItemCreateRequest): Promise<MarketplaceItemResponse> {
  return request(`${BASE}/api/v1/marketplace/items`, { method: 'POST', body: JSON.stringify(data) });
}

export async function get_marketplace_item(item_id: string): Promise<MarketplaceItemResponse> {
  return request(`${BASE}/api/v1/marketplace/items/${item_id}`);
}

export async function update_marketplace_item(item_id: string, data: MarketplaceItemUpdateRequest): Promise<MarketplaceItemResponse> {
  return request(`${BASE}/api/v1/marketplace/items/${item_id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function delete_marketplace_item(item_id: string): Promise<void> {
  return request(`${BASE}/api/v1/marketplace/items/${item_id}`, { method: 'DELETE' });
}

export async function list_notifications(params: NotificationListParams): Promise<NotificationListResponse> {
  const q = buildParams(params);
  return request(`${BASE}/api/v1/notifications${q ? `?${q}` : ''}`);
}

export async function mark_notification_read(notification_id: string): Promise<NotificationResponse> {
  return request(`${BASE}/api/v1/notifications/${notification_id}/read`, { method: 'PUT' });
}

export async function mark_all_notifications_read(user_id: string): Promise<{ updated_count: number }> {
  return request(`${BASE}/api/v1/notifications/mark-all-read`, { method: 'PUT', body: JSON.stringify({ user_id }) });
}

export async function send_test_email(data: TestEmailRequest): Promise<{ success: boolean; message: string }> {
  return request(`${BASE}/api/v1/email/send-test`, { method: 'POST', body: JSON.stringify(data) });
}