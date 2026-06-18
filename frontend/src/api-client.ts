import type {
  TaskListParams,
  TaskListResponse,
  TaskResponse,
  TaskStatusUpdateRequest,
  ClientListResponse,
  ProjectListParams,
  ProjectListResponse,
  ProjectResponse,
  ProjectCreateRequest,
  ProjectUpdateRequest,
  AgentListParams,
  AgentListResponse,
  AgentResponse,
  AgentCreateRequest,
  AgentUpdateRequest,
  AgentPreviewRequest,
  AgentPreviewResponse,
  KnowledgeFileResponse,
  KnowledgeFileListResponse,
  ChatListParams,
  ChatListResponse,
  ChatResponse,
  ChatCreateRequest,
  ChatDetailResponse,
  ChatMessageRequest,
  ChatMessageResponse,
  MessageFeedbackRequest,
  MessageFeedbackResponse,
  FavoriteListParams,
  FavoriteListResponse,
  FavoriteResponse,
  FavoriteCreateRequest,
  NotificationListParams,
  NotificationListResponse,
  NotificationResponse,
  ConnectorListResponse,
  AIModelListResponse,
  InstructionTemplateListResponse,
  GenerateInstructionsRequest,
  ImproveInstructionsRequest,
  GenerateInstructionsResponse,
  DashboardStatsResponse,
  GlobalSearchResponse,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

const API_BASE = `${BASE}/api/v1`;

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_tasks(params: TaskListParams = {}): Promise<TaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_task(task_id: string): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_task_status(task_id: string, body: TaskStatusUpdateRequest): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_clients(): Promise<ClientListResponse> {
  const res = await fetch(`${API_BASE}/clients`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_projects(params: ProjectListParams = {}): Promise<ProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_project(body: ProjectCreateRequest): Promise<ProjectResponse> {
  const res = await fetch(`${API_BASE}/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_project(project_id: string): Promise<ProjectResponse> {
  const res = await fetch(`${API_BASE}/projects/${project_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_project(project_id: string, body: ProjectUpdateRequest): Promise<ProjectResponse> {
  const res = await fetch(`${API_BASE}/projects/${project_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_project(project_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/projects/${project_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function archive_project(project_id: string): Promise<ProjectResponse> {
  const res = await fetch(`${API_BASE}/projects/${project_id}/archive`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_agents(params: AgentListParams = {}): Promise<AgentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/agents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_agent(body: AgentCreateRequest): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/agents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_agent(agent_id: string): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/agents/${agent_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_agent(agent_id: string, body: AgentUpdateRequest): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/agents/${agent_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_agent(agent_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/agents/${agent_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function publish_agent(agent_id: string): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/agents/${agent_id}/publish`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function clone_agent(agent_id: string): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/agents/${agent_id}/clone`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function preview_agent(agent_id: string, body: AgentPreviewRequest): Promise<AgentPreviewResponse> {
  const res = await fetch(`${API_BASE}/agents/${agent_id}/preview`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function upload_agent_knowledge(agent_id: string, file: File): Promise<KnowledgeFileResponse> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${API_BASE}/agents/${agent_id}/knowledge`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_agent_knowledge(agent_id: string): Promise<KnowledgeFileListResponse> {
  const res = await fetch(`${API_BASE}/agents/${agent_id}/knowledge`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_agent_knowledge(agent_id: string, file_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/agents/${agent_id}/knowledge/${file_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_chats(params: ChatListParams = {}): Promise<ChatListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/chats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_chat(body: ChatCreateRequest): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/chats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_chat(chat_id: string): Promise<ChatDetailResponse> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_chat(chat_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function archive_chat(chat_id: string): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}/archive`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function send_chat_message(chat_id: string, body: ChatMessageRequest): Promise<ChatMessageResponse> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function submit_message_feedback(chat_id: string, message_id: string, body: MessageFeedbackRequest): Promise<MessageFeedbackResponse> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}/messages/${message_id}/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function copy_message(chat_id: string, message_id: string): Promise<{ success: boolean }> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}/messages/${message_id}/copy`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_favorites(params: FavoriteListParams = {}): Promise<FavoriteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/favorites?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function add_favorite(body: FavoriteCreateRequest): Promise<FavoriteResponse> {
  const res = await fetch(`${API_BASE}/favorites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function remove_favorite(favorite_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/favorites/${favorite_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_notifications(params: NotificationListParams = {}): Promise<NotificationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_notification_read(notification_id: string): Promise<NotificationResponse> {
  const res = await fetch(`${API_BASE}/notifications/${notification_id}/read`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_all_notifications_read(): Promise<{ updated_count: number }> {
  const res = await fetch(`${API_BASE}/notifications/read-all`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_connectors(): Promise<ConnectorListResponse> {
  const res = await fetch(`${API_BASE}/connectors`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_ai_models(): Promise<AIModelListResponse> {
  const res = await fetch(`${API_BASE}/ai-models`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_instruction_templates(): Promise<InstructionTemplateListResponse> {
  const res = await fetch(`${API_BASE}/instruction-templates`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function generate_instructions(body: GenerateInstructionsRequest): Promise<GenerateInstructionsResponse> {
  const res = await fetch(`${API_BASE}/instructions/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function improve_instructions(body: ImproveInstructionsRequest): Promise<GenerateInstructionsResponse> {
  const res = await fetch(`${API_BASE}/instructions/improve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function global_search(q: string): Promise<GlobalSearchResponse> {
  const params = new URLSearchParams({ q });
  const res = await fetch(`${API_BASE}/global-search?${params}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}