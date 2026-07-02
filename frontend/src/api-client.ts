export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type {
  UserResponse,
  UserUpdateRequest,
  AgentResponse,
  AgentListResponse,
  AgentListParams,
  AgentCreateRequest,
  AgentUpdateRequest,
  GenerateInstructionsRequest,
  GenerateInstructionsResponse,
  ImproveInstructionsRequest,
  ModelRecommendationRequest,
  ModelRecommendationResponse,
  AIModelResponse,
  InstructionTemplateResponse,
  ProjectResponse,
  ProjectListResponse,
  ProjectListParams,
  ProjectCreateRequest,
  ProjectUpdateRequest,
  ChatResponse,
  ChatDetailResponse,
  ChatListResponse,
  ChatListParams,
  ChatCreateRequest,
  ChatUpdateRequest,
  MessageResponse,
  MessageListResponse,
  MessageCreateRequest,
  MessageFeedbackRequest,
  MessagePairResponse,
  FileResponse,
  FileListResponse,
  FileListParams,
  MarketplaceAgentListResponse,
  MarketplaceAgentDetailResponse,
  MarketplaceListParams,
  FavoriteResponse,
  FavoriteListResponse,
  FavoriteListParams,
  FavoriteCreateRequest,
  ConnectorResponse,
  ConnectorListResponse,
  ConnectorListParams,
  ConnectorCreateRequest,
  ConnectorUpdateRequest,
  ConnectorTestResponse,
  NotificationResponse,
  NotificationListResponse,
  NotificationListParams,
  WorklistItemResponse,
  WorklistItemListResponse,
  WorklistListParams,
  WorklistItemCreateRequest,
  WorklistItemUpdateRequest,
  DashboardStatsResponse,
} from './types';

const API_BASE = BASE;

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_current_user(): Promise<UserResponse> {
  const res = await fetch(`${API_BASE}/api/v1/users/me`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_current_user(data: UserUpdateRequest): Promise<UserResponse> {
  const res = await fetch(`${API_BASE}/api/v1/users/me`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_agents(params: AgentListParams = {}): Promise<AgentListResponse> {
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

export async function clone_agent(agent_id: string): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/clone`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function archive_agent(agent_id: string): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/archive`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function generate_agent_instructions(data: GenerateInstructionsRequest): Promise<GenerateInstructionsResponse> {
  const res = await fetch(`${API_BASE}/api/v1/agents/instructions/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function improve_agent_instructions(data: ImproveInstructionsRequest): Promise<GenerateInstructionsResponse> {
  const res = await fetch(`${API_BASE}/api/v1/agents/instructions/improve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_model_recommendation(data: ModelRecommendationRequest): Promise<ModelRecommendationResponse> {
  const res = await fetch(`${API_BASE}/api/v1/agents/model-recommendation`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_ai_models(): Promise<AIModelResponse[]> {
  const res = await fetch(`${API_BASE}/api/v1/ai-models`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_instruction_templates(): Promise<InstructionTemplateResponse[]> {
  const res = await fetch(`${API_BASE}/api/v1/instruction-templates`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_projects(params: ProjectListParams = {}): Promise<ProjectListResponse> {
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

export async function list_chats(params: ChatListParams = {}): Promise<ChatListResponse> {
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

export async function update_chat(chat_id: string, data: ChatUpdateRequest): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/api/v1/chats/${chat_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_chat(chat_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/chats/${chat_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function archive_chat(chat_id: string): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/api/v1/chats/${chat_id}/archive`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_chat_messages(chat_id: string, page = 1, page_size = 50): Promise<MessageListResponse> {
  const q = new URLSearchParams({ page: String(page), page_size: String(page_size) });
  const res = await fetch(`${API_BASE}/api/v1/chats/${chat_id}/messages?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function send_message(chat_id: string, data: MessageCreateRequest): Promise<MessagePairResponse> {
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

export async function copy_message_content(chat_id: string, message_id: string): Promise<{ content: string }> {
  const res = await fetch(`${API_BASE}/api/v1/chats/${chat_id}/messages/${message_id}/copy`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_files(params: FileListParams = {}): Promise<FileListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/files?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function upload_file(file: File, agent_id?: string, project_id?: string): Promise<FileResponse> {
  const formData = new FormData();
  formData.append('file', file);
  if (agent_id) formData.append('agent_id', agent_id);
  if (project_id) formData.append('project_id', project_id);
  const res = await fetch(`${API_BASE}/api/v1/files`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_file(file_id: string): Promise<FileResponse> {
  const res = await fetch(`${API_BASE}/api/v1/files/${file_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_file(file_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/files/${file_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function download_file(file_id: string): Promise<Blob> {
  const res = await fetch(`${API_BASE}/api/v1/files/${file_id}/download`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}

export async function list_marketplace_agents(params: MarketplaceListParams = {}): Promise<MarketplaceAgentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/marketplace/agents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_marketplace_agent(agent_id: string): Promise<MarketplaceAgentDetailResponse> {
  const res = await fetch(`${API_BASE}/api/v1/marketplace/agents/${agent_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_favorites(params: FavoriteListParams = {}): Promise<FavoriteListResponse> {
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

export async function list_connectors(params: ConnectorListParams = {}): Promise<ConnectorListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/connectors?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_connector(data: ConnectorCreateRequest): Promise<ConnectorResponse> {
  const res = await fetch(`${API_BASE}/api/v1/connectors`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_connector(connector_id: string): Promise<ConnectorResponse> {
  const res = await fetch(`${API_BASE}/api/v1/connectors/${connector_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_connector(connector_id: string, data: ConnectorUpdateRequest): Promise<ConnectorResponse> {
  const res = await fetch(`${API_BASE}/api/v1/connectors/${connector_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_connector(connector_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/connectors/${connector_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function test_connector(connector_id: string): Promise<ConnectorTestResponse> {
  const res = await fetch(`${API_BASE}/api/v1/connectors/${connector_id}/test`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_notifications(params: NotificationListParams = {}): Promise<NotificationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_unread_notification_count(): Promise<{ count: number }> {
  const res = await fetch(`${API_BASE}/api/v1/notifications/unread-count`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_notification_read(notification_id: string): Promise<NotificationResponse> {
  const res = await fetch(`${API_BASE}/api/v1/notifications/${notification_id}/read`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_all_notifications_read(): Promise<{ updated_count: number }> {
  const res = await fetch(`${API_BASE}/api/v1/notifications/mark-all-read`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_worklist_items(params: WorklistListParams = {}): Promise<WorklistItemListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/worklist?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_worklist_item(data: WorklistItemCreateRequest): Promise<WorklistItemResponse> {
  const res = await fetch(`${API_BASE}/api/v1/worklist`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_item(item_id: string): Promise<WorklistItemResponse> {
  const res = await fetch(`${API_BASE}/api/v1/worklist/${item_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_worklist_item(item_id: string, data: WorklistItemUpdateRequest): Promise<WorklistItemResponse> {
  const res = await fetch(`${API_BASE}/api/v1/worklist/${item_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_worklist_item(item_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/worklist/${item_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${API_BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}