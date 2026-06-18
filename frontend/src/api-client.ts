export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type {
  NotificationListResponse,
  NotificationResponse,
  TaskListResponse,
  TaskResponse,
  TaskStatusUpdateRequest,
  TaskListParams,
  ClientListResponse,
  ProjectListResponse,
  ProjectResponse,
  ProjectCreateRequest,
  ProjectUpdateRequest,
  ProjectListParams,
  ChatListResponse,
  ChatResponse,
  ChatCreateRequest,
  ChatDetailResponse,
  MessageResponse,
  MessageCreateRequest,
  MessageFeedbackRequest,
  ChatListParams,
  AgentListResponse,
  AgentResponse,
  AgentCreateRequest,
  AgentUpdateRequest,
  AgentListParams,
  AgentPreviewRequest,
  AgentPreviewResponse,
  KnowledgeFileListResponse,
  KnowledgeFileResponse,
  InstructionGenerateRequest,
  InstructionImproveRequest,
  InstructionGenerateResponse,
  ModelListResponse,
  ModelRecommendRequest,
  ModelRecommendResponse,
  FavoriteListResponse,
  FavoriteResponse,
  FavoriteCreateRequest,
  FavoriteListParams,
  DashboardStatsResponse,
  ConnectorListResponse,
  UserProfileResponse,
  ArchiveListResponse,
  ArchiveResponse,
  ArchiveListParams,
} from './types';

const API_BASE = BASE;

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_notifications(params: { unread_only?: boolean; page?: number; page_size?: number } = {}): Promise<NotificationListResponse> {
  const q = new URLSearchParams();
  if (params.unread_only !== undefined) q.set('unread_only', String(params.unread_only));
  if (params.page !== undefined) q.set('page', String(params.page));
  if (params.page_size !== undefined) q.set('page_size', String(params.page_size));
  const res = await fetch(`${API_BASE}/api/v1/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_notification_read(notification_id: string): Promise<NotificationResponse> {
  const res = await fetch(`${API_BASE}/api/v1/notifications/${notification_id}/read`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_notification_count(): Promise<{ unread_count: number }> {
  const res = await fetch(`${API_BASE}/api/v1/notifications/count`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_tasks(params: TaskListParams = {}): Promise<TaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_task(task_id: string): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/api/v1/tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_task_status(task_id: string, data: TaskStatusUpdateRequest): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/api/v1/tasks/${task_id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_clients(): Promise<ClientListResponse> {
  const res = await fetch(`${API_BASE}/api/v1/clients`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_projects(params: ProjectListParams = {}): Promise<ProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_project(data: ProjectCreateRequest): Promise<ProjectResponse> {
  const res = await fetch(`${API_BASE}/api/v1/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_project(project_id: string): Promise<ProjectResponse> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_project(project_id: string, data: ProjectUpdateRequest): Promise<ProjectResponse> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_project(project_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function archive_project(project_id: string): Promise<ProjectResponse> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}/archive`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_chats(params: ChatListParams = {}): Promise<ChatListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/chats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_chat(data: ChatCreateRequest): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/api/v1/chats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_chat(chat_id: string): Promise<ChatDetailResponse> {
  const res = await fetch(`${API_BASE}/api/v1/chats/${chat_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_chat(chat_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/chats/${chat_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function send_message(chat_id: string, data: MessageCreateRequest): Promise<MessageResponse> {
  const res = await fetch(`${API_BASE}/api/v1/chats/${chat_id}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function submit_message_feedback(chat_id: string, message_id: string, data: MessageFeedbackRequest): Promise<MessageResponse> {
  const res = await fetch(`${API_BASE}/api/v1/chats/${chat_id}/messages/${message_id}/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function copy_message(chat_id: string, message_id: string): Promise<{ success: boolean }> {
  const res = await fetch(`${API_BASE}/api/v1/chats/${chat_id}/messages/${message_id}/copy`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_agents(params: AgentListParams = {}): Promise<AgentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/agents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_agent(data: AgentCreateRequest): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/agents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_agent(agent_id: string): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_agent(agent_id: string, data: AgentUpdateRequest): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_agent(agent_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function publish_agent(agent_id: string): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/publish`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function preview_agent(agent_id: string, data: AgentPreviewRequest): Promise<AgentPreviewResponse> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/preview`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function clear_agent_preview(agent_id: string): Promise<{ success: boolean }> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/preview/clear`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_agent_knowledge(agent_id: string): Promise<KnowledgeFileListResponse> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/knowledge`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function upload_agent_knowledge(agent_id: string, file: File): Promise<KnowledgeFileResponse> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/knowledge`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_agent_knowledge(agent_id: string, file_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/knowledge/${file_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function generate_agent_instructions(data: InstructionGenerateRequest): Promise<InstructionGenerateResponse> {
  const res = await fetch(`${API_BASE}/api/v1/agents/instructions/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function improve_agent_instructions(data: InstructionImproveRequest): Promise<InstructionGenerateResponse> {
  const res = await fetch(`${API_BASE}/api/v1/agents/instructions/improve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_models(): Promise<ModelListResponse> {
  const res = await fetch(`${API_BASE}/api/v1/models`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function recommend_model(data: ModelRecommendRequest): Promise<ModelRecommendResponse> {
  const res = await fetch(`${API_BASE}/api/v1/models/recommend`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_favorites(params: FavoriteListParams = {}): Promise<FavoriteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/favorites?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function add_favorite(data: FavoriteCreateRequest): Promise<FavoriteResponse> {
  const res = await fetch(`${API_BASE}/api/v1/favorites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function remove_favorite(favorite_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/favorites/${favorite_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${API_BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_connectors(): Promise<ConnectorListResponse> {
  const res = await fetch(`${API_BASE}/api/v1/connectors`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user_profile(): Promise<UserProfileResponse> {
  const res = await fetch(`${API_BASE}/api/v1/user/profile`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_archives(params: ArchiveListParams = {}): Promise<ArchiveListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/archives?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function restore_archive(archive_id: string): Promise<ArchiveResponse> {
  const res = await fetch(`${API_BASE}/api/v1/archives/${archive_id}/restore`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}