import type {
  User, UserCreate, UserUpdate, UserListResponse, UserListParams,
  Team, TeamCreate, TeamUpdate, TeamListResponse, TeamListParams,
  TeamMember, TeamMemberAdd, TeamMemberListResponse,
  Project, ProjectCreate, ProjectUpdate, ProjectListResponse, ProjectListParams,
  Task, TaskDetail, TaskCreate, TaskUpdate, TaskStatusUpdate, TaskListResponse, TaskListParams,
  TaskAssignment, TaskAssignmentCreate, TaskAssignmentListResponse,
  TaskComment, TaskCommentCreate, TaskCommentUpdate, TaskCommentListResponse,
  TaskAttachment, TaskAttachmentCreate, TaskAttachmentListResponse,
  TaskWatcher, TaskWatcherAdd, TaskWatcherListResponse,
  TaskDependency, TaskDependencyAdd, TaskDependencyListResponse,
  ActivityLogListResponse,
  WorklistResponse, WorklistParams,
  DashboardStats,
  Notification, NotificationListResponse, NotificationListParams,
  EmailSettings, EmailSettingsUpdate,
  MarketplaceItem, MarketplaceItemListResponse, MarketplaceItemListParams
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  return handleResponse(res);
}
export async function list_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/users?${q}`);
  return handleResponse(res);
}
export async function create_user(data: UserCreate): Promise<User> {
  const res = await fetch(`${API_BASE}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function get_user(user_id: string): Promise<User> {
  const res = await fetch(`${API_BASE}/users/${user_id}`);
  return handleResponse(res);
}
export async function update_user(user_id: string, data: UserUpdate): Promise<User> {
  const res = await fetch(`${API_BASE}/users/${user_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_user(user_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/users/${user_id}`, { method: 'DELETE' });
  return handleResponse(res);
}
export async function list_teams(params: TeamListParams = {}): Promise<TeamListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/teams?${q}`);
  return handleResponse(res);
}
export async function create_team(data: TeamCreate): Promise<Team> {
  const res = await fetch(`${API_BASE}/teams`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function get_team(team_id: string): Promise<Team> {
  const res = await fetch(`${API_BASE}/teams/${team_id}`);
  return handleResponse(res);
}
export async function update_team(team_id: string, data: TeamUpdate): Promise<Team> {
  const res = await fetch(`${API_BASE}/teams/${team_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_team(team_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/teams/${team_id}`, { method: 'DELETE' });
  return handleResponse(res);
}
export async function list_team_members(team_id: string): Promise<TeamMemberListResponse> {
  const res = await fetch(`${API_BASE}/teams/${team_id}/members`);
  return handleResponse(res);
}
export async function add_team_member(team_id: string, data: TeamMemberAdd): Promise<TeamMember> {
  const res = await fetch(`${API_BASE}/teams/${team_id}/members`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function remove_team_member(team_id: string, user_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/teams/${team_id}/members/${user_id}`, { method: 'DELETE' });
  return handleResponse(res);
}
export async function list_projects(params: ProjectListParams = {}): Promise<ProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/projects?${q}`);
  return handleResponse(res);
}
export async function create_project(data: ProjectCreate): Promise<Project> {
  const res = await fetch(`${API_BASE}/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function get_project(project_id: string): Promise<Project> {
  const res = await fetch(`${API_BASE}/projects/${project_id}`);
  return handleResponse(res);
}
export async function update_project(project_id: string, data: ProjectUpdate): Promise<Project> {
  const res = await fetch(`${API_BASE}/projects/${project_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_project(project_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/projects/${project_id}`, { method: 'DELETE' });
  return handleResponse(res);
}
export async function list_tasks(params: TaskListParams = {}): Promise<TaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/tasks?${q}`);
  return handleResponse(res);
}
export async function create_task(data: TaskCreate): Promise<Task> {
  const res = await fetch(`${API_BASE}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function get_task(task_id: string): Promise<TaskDetail> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}`);
  return handleResponse(res);
}
export async function update_task(task_id: string, data: TaskUpdate): Promise<Task> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_task(task_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}`, { method: 'DELETE' });
  return handleResponse(res);
}
export async function update_task_status(task_id: string, data: TaskStatusUpdate): Promise<Task> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function list_task_assignments(task_id: string): Promise<TaskAssignmentListResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/assignments`);
  return handleResponse(res);
}
export async function create_task_assignment(task_id: string, data: TaskAssignmentCreate): Promise<TaskAssignment> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/assignments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_task_assignment(task_id: string, assignment_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/assignments/${assignment_id}`, { method: 'DELETE' });
  return handleResponse(res);
}
export async function list_task_comments(task_id: string, params: { page?: number; page_size?: number } = {}): Promise<TaskCommentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/tasks/${task_id}/comments?${q}`);
  return handleResponse(res);
}
export async function create_task_comment(task_id: string, data: TaskCommentCreate): Promise<TaskComment> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function update_task_comment(task_id: string, comment_id: string, data: TaskCommentUpdate): Promise<TaskComment> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/comments/${comment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_task_comment(task_id: string, comment_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/comments/${comment_id}`, { method: 'DELETE' });
  return handleResponse(res);
}
export async function list_task_attachments(task_id: string): Promise<TaskAttachmentListResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/attachments`);
  return handleResponse(res);
}
export async function create_task_attachment(task_id: string, data: TaskAttachmentCreate): Promise<TaskAttachment> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/attachments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_task_attachment(task_id: string, attachment_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/attachments/${attachment_id}`, { method: 'DELETE' });
  return handleResponse(res);
}
export async function list_task_watchers(task_id: string): Promise<TaskWatcherListResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/watchers`);
  return handleResponse(res);
}
export async function add_task_watcher(task_id: string, data: TaskWatcherAdd): Promise<TaskWatcher> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/watchers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function remove_task_watcher(task_id: string, watcher_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/watchers/${watcher_id}`, { method: 'DELETE' });
  return handleResponse(res);
}
export async function list_task_dependencies(task_id: string): Promise<TaskDependencyListResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/dependencies`);
  return handleResponse(res);
}
export async function add_task_dependency(task_id: string, data: TaskDependencyAdd): Promise<TaskDependency> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/dependencies`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function remove_task_dependency(task_id: string, dependency_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/dependencies/${dependency_id}`, { method: 'DELETE' });
  return handleResponse(res);
}
export async function list_task_activity(task_id: string, params: { page?: number; page_size?: number } = {}): Promise<ActivityLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/tasks/${task_id}/activity?${q}`);
  return handleResponse(res);
}
export async function get_my_worklist(params: WorklistParams = {}): Promise<WorklistResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/worklist/my?${q}`);
  return handleResponse(res);
}
export async function get_team_worklist(team_id: string, params: WorklistParams = {}): Promise<WorklistResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/worklist/team/${team_id}?${q}`);
  return handleResponse(res);
}
export async function get_project_worklist(project_id: string, params: WorklistParams = {}): Promise<WorklistResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/worklist/project/${project_id}?${q}`);
  return handleResponse(res);
}
export async function get_dashboard_stats(user_id?: string): Promise<DashboardStats> {
  const q = new URLSearchParams();
  if (user_id) q.set('user_id', user_id);
  const res = await fetch(`${API_BASE}/dashboard/stats?${q}`);
  return handleResponse(res);
}
export async function list_notifications(params: NotificationListParams): Promise<NotificationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/notifications?${q}`);
  return handleResponse(res);
}
export async function mark_notification_read(notification_id: string): Promise<Notification> {
  const res = await fetch(`${API_BASE}/notifications/${notification_id}/read`, { method: 'PATCH' });
  return handleResponse(res);
}
export async function mark_all_notifications_read(user_id: string): Promise<{ updated_count: number }> {
  const res = await fetch(`${API_BASE}/notifications/read-all`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user_id })
  });
  return handleResponse(res);
}
export async function get_email_settings(user_id: string): Promise<EmailSettings> {
  const res = await fetch(`${API_BASE}/email/settings?user_id=${user_id}`);
  return handleResponse(res);
}
export async function update_email_settings(data: EmailSettingsUpdate): Promise<EmailSettings> {
  const res = await fetch(`${API_BASE}/email/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function list_marketplace_items(params: MarketplaceItemListParams = {}): Promise<MarketplaceItemListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/marketplace/items?${q}`);
  return handleResponse(res);
}
export async function get_marketplace_item(item_id: string): Promise<MarketplaceItem> {
  const res = await fetch(`${API_BASE}/marketplace/items/${item_id}`);
  return handleResponse(res);
}