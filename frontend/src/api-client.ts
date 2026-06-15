import type {
  UserResponse, UserCreateRequest, UserUpdateRequest, UserListResponse, UserListParams,
  TeamResponse, TeamCreateRequest, TeamUpdateRequest, TeamListResponse, TeamListParams,
  TeamMemberResponse, TeamMemberAddRequest, TeamMemberListResponse,
  ProjectResponse, ProjectCreateRequest, ProjectUpdateRequest, ProjectListResponse, ProjectListParams,
  TaskResponse, TaskDetailResponse, TaskCreateRequest, TaskUpdateRequest, TaskListResponse, TaskListParams,
  TaskBulkUpdateRequest, TaskBulkUpdateResponse, TaskBulkDeleteRequest, TaskBulkDeleteResponse,
  TaskAssignmentResponse, TaskAssignmentCreateRequest, TaskAssignmentListResponse,
  TaskCommentResponse, TaskCommentCreateRequest, TaskCommentUpdateRequest, TaskCommentListResponse,
  TaskAttachmentResponse, TaskAttachmentListResponse,
  TaskWatcherResponse, TaskWatcherAddRequest, TaskWatcherListResponse,
  TaskDependencyResponse, TaskDependencyCreateRequest, TaskDependencyListResponse,
  TaskActivityListResponse, MyTasksParams, TeamWorklistParams, ProjectWorklistParams,
  DashboardStatsResponse, DashboardStatsParams, RecentActivityResponse, RecentActivityParams,
  NotificationResponse, NotificationListResponse, NotificationListParams,
  MarkAllReadRequest, MarkAllReadResponse,
  MarketplaceItemResponse, MarketplaceItemListResponse, MarketplaceItemListParams,
  EmailSettingsResponse, EmailSettingsUpdateRequest, ArchiveTasksResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
function buildQuery(params: object): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else { q.set(k, String(v)); }
  });
  return q.toString();
}
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = buildQuery(params);
  const res = await fetch(`${API_BASE}/users${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_user(data: UserCreateRequest): Promise<UserResponse> {
  const res = await fetch(`${API_BASE}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_user(user_id: string): Promise<UserResponse> {
  const res = await fetch(`${API_BASE}/users/${user_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_user(user_id: string, data: UserUpdateRequest): Promise<UserResponse> {
  const res = await fetch(`${API_BASE}/users/${user_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_user(user_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/users/${user_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_teams(params: TeamListParams = {}): Promise<TeamListResponse> {
  const q = buildQuery(params);
  const res = await fetch(`${API_BASE}/teams${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_team(data: TeamCreateRequest): Promise<TeamResponse> {
  const res = await fetch(`${API_BASE}/teams`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_team(team_id: string): Promise<TeamResponse> {
  const res = await fetch(`${API_BASE}/teams/${team_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_team(team_id: string, data: TeamUpdateRequest): Promise<TeamResponse> {
  const res = await fetch(`${API_BASE}/teams/${team_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_team(team_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/teams/${team_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_team_members(team_id: string): Promise<TeamMemberListResponse> {
  const res = await fetch(`${API_BASE}/teams/${team_id}/members`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function add_team_member(team_id: string, data: TeamMemberAddRequest): Promise<TeamMemberResponse> {
  const res = await fetch(`${API_BASE}/teams/${team_id}/members`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function remove_team_member(team_id: string, user_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/teams/${team_id}/members/${user_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_projects(params: ProjectListParams = {}): Promise<ProjectListResponse> {
  const q = buildQuery(params);
  const res = await fetch(`${API_BASE}/projects${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_project(data: ProjectCreateRequest): Promise<ProjectResponse> {
  const res = await fetch(`${API_BASE}/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_project(project_id: string): Promise<ProjectResponse> {
  const res = await fetch(`${API_BASE}/projects/${project_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_project(project_id: string, data: ProjectUpdateRequest): Promise<ProjectResponse> {
  const res = await fetch(`${API_BASE}/projects/${project_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_project(project_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/projects/${project_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_tasks(params: TaskListParams = {}): Promise<TaskListResponse> {
  const q = buildQuery(params);
  const res = await fetch(`${API_BASE}/tasks${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_task(data: TaskCreateRequest): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_task(task_id: string): Promise<TaskDetailResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_task(task_id: string, data: TaskUpdateRequest): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_task(task_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function bulk_update_tasks(data: TaskBulkUpdateRequest): Promise<TaskBulkUpdateResponse> {
  const res = await fetch(`${API_BASE}/tasks/bulk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function bulk_delete_tasks(data: TaskBulkDeleteRequest): Promise<TaskBulkDeleteResponse> {
  const res = await fetch(`${API_BASE}/tasks/bulk`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_task_assignments(task_id: string): Promise<TaskAssignmentListResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/assignments`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_task_assignment(task_id: string, data: TaskAssignmentCreateRequest): Promise<TaskAssignmentResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/assignments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_task_assignment(task_id: string, assignment_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/assignments/${assignment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_task_comments(task_id: string, page = 1, page_size = 20): Promise<TaskCommentListResponse> {
  const q = buildQuery({ page, page_size });
  const res = await fetch(`${API_BASE}/tasks/${task_id}/comments${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_task_comment(task_id: string, data: TaskCommentCreateRequest): Promise<TaskCommentResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_task_comment(task_id: string, comment_id: string, data: TaskCommentUpdateRequest): Promise<TaskCommentResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/comments/${comment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_task_comment(task_id: string, comment_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/comments/${comment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_task_attachments(task_id: string): Promise<TaskAttachmentListResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/attachments`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_task_attachment(task_id: string, file: File, uploaded_by_id: string): Promise<TaskAttachmentResponse> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('uploaded_by_id', uploaded_by_id);
  const res = await fetch(`${API_BASE}/tasks/${task_id}/attachments`, {
    method: 'POST',
    body: formData
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function download_task_attachment(task_id: string, attachment_id: string): Promise<Blob> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/attachments/${attachment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}
export async function delete_task_attachment(task_id: string, attachment_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/attachments/${attachment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_task_watchers(task_id: string): Promise<TaskWatcherListResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/watchers`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function add_task_watcher(task_id: string, data: TaskWatcherAddRequest): Promise<TaskWatcherResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/watchers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function remove_task_watcher(task_id: string, watcher_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/watchers/${watcher_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_task_dependencies(task_id: string): Promise<TaskDependencyListResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/dependencies`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_task_dependency(task_id: string, data: TaskDependencyCreateRequest): Promise<TaskDependencyResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/dependencies`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_task_dependency(task_id: string, dependency_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/dependencies/${dependency_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_task_activity(task_id: string, page = 1, page_size = 20): Promise<TaskActivityListResponse> {
  const q = buildQuery({ page, page_size });
  const res = await fetch(`${API_BASE}/tasks/${task_id}/activity${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_my_tasks(params: MyTasksParams): Promise<TaskListResponse> {
  const q = buildQuery(params);
  const res = await fetch(`${API_BASE}/worklist/my-tasks${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_team_worklist(team_id: string, params: TeamWorklistParams = {}): Promise<TaskListResponse> {
  const q = buildQuery(params);
  const res = await fetch(`${API_BASE}/worklist/team/${team_id}${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_project_worklist(project_id: string, params: ProjectWorklistParams = {}): Promise<TaskListResponse> {
  const q = buildQuery(params);
  const res = await fetch(`${API_BASE}/worklist/project/${project_id}${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(params: DashboardStatsParams = {}): Promise<DashboardStatsResponse> {
  const q = buildQuery(params);
  const res = await fetch(`${API_BASE}/dashboard/stats${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_recent_activity(params: RecentActivityParams = {}): Promise<RecentActivityResponse> {
  const q = buildQuery(params);
  const res = await fetch(`${API_BASE}/dashboard/recent-activity${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_notifications(params: NotificationListParams): Promise<NotificationListResponse> {
  const q = buildQuery(params);
  const res = await fetch(`${API_BASE}/notifications${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_notification_read(notification_id: string): Promise<NotificationResponse> {
  const res = await fetch(`${API_BASE}/notifications/${notification_id}/read`, { method: 'PUT' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_all_notifications_read(data: MarkAllReadRequest): Promise<MarkAllReadResponse> {
  const res = await fetch(`${API_BASE}/notifications/mark-all-read`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_marketplace_items(params: MarketplaceItemListParams = {}): Promise<MarketplaceItemListResponse> {
  const q = buildQuery(params);
  const res = await fetch(`${API_BASE}/marketplace/items${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_marketplace_item(item_id: string): Promise<MarketplaceItemResponse> {
  const res = await fetch(`${API_BASE}/marketplace/items/${item_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_email_settings(user_id: string): Promise<EmailSettingsResponse> {
  const q = buildQuery({ user_id });
  const res = await fetch(`${API_BASE}/settings/email${q ? `?${q}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_email_settings(data: EmailSettingsUpdateRequest): Promise<EmailSettingsResponse> {
  const res = await fetch(`${API_BASE}/settings/email`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function archive_old_tasks(): Promise<ArchiveTasksResponse> {
  const res = await fetch(`${API_BASE}/admin/archive-tasks`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}