import type {
  Task,
  TaskCreate,
  TaskUpdate,
  TaskListResponse,
  TaskListParams,
  TaskGroupedResponse,
  TaskAssign,
  TaskWatcher,
  Comment,
  CommentCreate,
  CommentUpdate,
  CommentListResponse,
  Attachment,
  ActivityLogListResponse,
  Client,
  ClientCreate,
  ClientUpdate,
  ClientListResponse,
  Project,
  ProjectCreate,
  ProjectUpdate,
  ProjectListResponse,
  ProjectSummary,
  Step,
  StepCreate,
  StepUpdate,
  StepListResponse,
  User,
  UserCreate,
  UserUpdate,
  UserListResponse,
  DashboardStats,
  ActivityLog,
  Template,
  TemplateApply,
  TemplateListResponse,
  Favorite,
  FavoriteCreate,
  FavoriteListResponse,
  Chat,
  ChatCreate,
  ChatUpdate,
  ChatListResponse,
  ChatMessage,
  ChatMessageCreate,
  ChatMessageListResponse,
  NotificationListResponse,
  Notification
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

const API_BASE = `${BASE}/api/v1`;

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_clients(params: {
  search?: string;
  status?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
} = {}): Promise<ClientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/clients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_client(data: ClientCreate): Promise<Client> {
  const res = await fetch(`${API_BASE}/clients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_client(client_id: string): Promise<Client> {
  const res = await fetch(`${API_BASE}/clients/${client_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_client(client_id: string, data: ClientUpdate): Promise<Client> {
  const res = await fetch(`${API_BASE}/clients/${client_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_client(client_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/clients/${client_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_projects(params: {
  search?: string;
  client_id?: string;
  status?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
} = {}): Promise<ProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_project(data: ProjectCreate): Promise<Project> {
  const res = await fetch(`${API_BASE}/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_project(project_id: string): Promise<Project> {
  const res = await fetch(`${API_BASE}/projects/${project_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_project(project_id: string, data: ProjectUpdate): Promise<Project> {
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

export async function search_projects(q: string, limit?: number): Promise<ProjectSummary[]> {
  const params = new URLSearchParams({ q });
  if (limit !== undefined) params.set('limit', String(limit));
  const res = await fetch(`${API_BASE}/projects/search?${params}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_steps(params: {
  project_id?: string;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
} = {}): Promise<StepListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/steps?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_step(data: StepCreate): Promise<Step> {
  const res = await fetch(`${API_BASE}/steps`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_step(step_id: string): Promise<Step> {
  const res = await fetch(`${API_BASE}/steps/${step_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_step(step_id: string, data: StepUpdate): Promise<Step> {
  const res = await fetch(`${API_BASE}/steps/${step_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_step(step_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/steps/${step_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_tasks(params: TaskListParams = {}): Promise<TaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_task(data: TaskCreate): Promise<Task> {
  const res = await fetch(`${API_BASE}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_tasks_grouped(params: {
  search?: string;
  client_id?: string;
  project_id?: string;
  status?: string;
  clients_per_page?: number;
} = {}): Promise<TaskGroupedResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/tasks/grouped?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_task(task_id: string): Promise<Task> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_task(task_id: string, data: TaskUpdate): Promise<Task> {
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

export async function complete_task(task_id: string): Promise<Task> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/complete`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function assign_task(task_id: string, data: TaskAssign): Promise<Task> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/assign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_task_comments(task_id: string, params: { page?: number; page_size?: number } = {}): Promise<CommentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/tasks/${task_id}/comments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_task_comment(task_id: string, data: CommentCreate): Promise<Comment> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_task_comment(task_id: string, comment_id: string): Promise<Comment> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/comments/${comment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_task_comment(task_id: string, comment_id: string, data: CommentUpdate): Promise<Comment> {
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

export async function list_task_attachments(task_id: string): Promise<Attachment[]> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/attachments`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function upload_task_attachment(task_id: string, file: File): Promise<Attachment> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${API_BASE}/tasks/${task_id}/attachments`, {
    method: 'POST',
    body: formData
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_task_attachment(task_id: string, attachment_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/attachments/${attachment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function watch_task(task_id: string): Promise<TaskWatcher> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/watch`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function unwatch_task(task_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/watch`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_task_activity(task_id: string, params: { page?: number; page_size?: number } = {}): Promise<ActivityLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/tasks/${task_id}/activity?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function export_tasks(params: {
  client_id?: string;
  project_id?: string;
  status?: string;
  format?: 'csv' | 'json';
} = {}): Promise<Blob | Task[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/tasks/export?${q}`);
  if (!res.ok) throw new Error(await res.text());
  if (params.format === 'json') return res.json();
  return res.blob();
}

export async function list_users(params: {
  search?: string;
  role?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
} = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_user(data: UserCreate): Promise<User> {
  const res = await fetch(`${API_BASE}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user(user_id: string): Promise<User> {
  const res = await fetch(`${API_BASE}/users/${user_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user(user_id: string, data: UserUpdate): Promise<User> {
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

export async function get_current_user(): Promise<User> {
  const res = await fetch(`${API_BASE}/users/me`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_current_user(data: UserUpdate): Promise<User> {
  const res = await fetch(`${API_BASE}/users/me`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_recent_activity(limit?: number): Promise<ActivityLog[]> {
  const q = new URLSearchParams();
  if (limit !== undefined) q.set('limit', String(limit));
  const res = await fetch(`${API_BASE}/dashboard/recent-activity?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_marketplace_templates(params: {
  search?: string;
  category?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
} = {}): Promise<TemplateListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/marketplace/templates?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_marketplace_template(template_id: string): Promise<Template> {
  const res = await fetch(`${API_BASE}/marketplace/templates/${template_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function apply_marketplace_template(template_id: string, data: TemplateApply): Promise<Project> {
  const res = await fetch(`${API_BASE}/marketplace/templates/${template_id}/apply`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_favorites(params: {
  item_type?: string;
  page?: number;
  page_size?: number;
} = {}): Promise<FavoriteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/favorites?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function add_favorite(data: FavoriteCreate): Promise<Favorite> {
  const res = await fetch(`${API_BASE}/favorites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function remove_favorite(favorite_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/favorites/${favorite_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_chats(params: {
  search?: string;
  is_archived?: boolean;
  page?: number;
  page_size?: number;
} = {}): Promise<ChatListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (typeof v === 'boolean') {
      q.set(k, v ? 'true' : 'false');
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${API_BASE}/chats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_chat(data: ChatCreate = {}): Promise<Chat> {
  const res = await fetch(`${API_BASE}/chats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_chat(chat_id: string): Promise<Chat> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_chat(chat_id: string, data: ChatUpdate): Promise<Chat> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_chat(chat_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_chat_messages(chat_id: string, params: { page?: number; page_size?: number } = {}): Promise<ChatMessageListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/chats/${chat_id}/messages?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function send_chat_message(chat_id: string, data: ChatMessageCreate): Promise<ChatMessage> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function archive_chat(chat_id: string): Promise<Chat> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}/archive`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_notifications(params: {
  is_read?: boolean;
  page?: number;
  page_size?: number;
} = {}): Promise<NotificationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    if (typeof v === 'boolean') {
      q.set(k, v ? 'true' : 'false');
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${API_BASE}/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_notification_count(): Promise<{ unread_count: number }> {
  const res = await fetch(`${API_BASE}/notifications/count`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_notification_read(notification_id: string): Promise<Notification> {
  const res = await fetch(`${API_BASE}/notifications/${notification_id}/read`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_all_notifications_read(): Promise<{ marked_count: number }> {
  const res = await fetch(`${API_BASE}/notifications/mark-all-read`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}