export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type {
  UserResponse,
  ProjectCreate,
  ProjectUpdate,
  ProjectResponse,
  ProjectListResponse,
  ProjectListParams,
  ChatCreate,
  ChatUpdate,
  ChatResponse,
  ChatDetailResponse,
  ChatListResponse,
  ChatListParams,
  MessageCreate,
  MessagePairResponse,
  MessageResponse,
  MessageFeedbackUpdate,
  AgentCreate,
  AgentUpdate,
  AgentResponse,
  AgentListResponse,
  AgentListParams,
  AgentPreviewRequest,
  AgentPreviewResponse,
  GenerateInstructionsRequest,
  ImproveInstructionsRequest,
  GenerateInstructionsResponse,
  InstructionTemplateResponse,
  AIModelResponse,
  ModelRecommendationRequest,
  ModelRecommendationResponse,
  KnowledgeFileResponse,
  KnowledgeFileListResponse,
  KnowledgeFileListParams,
  FavoriteCreate,
  FavoriteResponse,
  FavoriteListResponse,
  FavoriteListParams,
  MarketplaceAgentResponse,
  MarketplaceAgentListResponse,
  MarketplaceAgentListParams,
  WorklistItemCreate,
  WorklistItemUpdate,
  WorklistItemResponse,
  WorklistItemListResponse,
  WorklistItemListParams,
  WorklistStatus,
  NotificationResponse,
  NotificationListResponse,
  NotificationListParams,
  ConnectorResponse,
  ConnectorConnectRequest,
  DashboardStatsResponse,
  GlobalSearchResponse,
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

export async function create_project(data: ProjectCreate): Promise<ProjectResponse> {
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

export async function update_project(project_id: string, data: ProjectUpdate): Promise<ProjectResponse> {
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

export async function create_chat(data: ChatCreate): Promise<ChatResponse> {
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

export async function update_chat(chat_id: string, data: ChatUpdate): Promise<ChatResponse> {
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
  const res = await fetch(`${API_BASE}/api/v1/chats/${chat_id}/archive`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function send_message(chat_id: string, data: MessageCreate): Promise<MessagePairResponse> {
  const res = await fetch(`${API_BASE}/api/v1/chats/${chat_id}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_message_feedback(chat_id: string, message_id: string, data: MessageFeedbackUpdate): Promise<MessageResponse> {
  const res = await fetch(`${API_BASE}/api/v1/chats/${chat_id}/messages/${message_id}/feedback`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function copy_message(chat_id: string, message_id: string): Promise<{ content: string }> {
  const res = await fetch(`${API_BASE}/api/v1/chats/${chat_id}/messages/${message_id}/copy`, { method: 'POST' });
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

export async function create_agent(data: AgentCreate): Promise<AgentResponse> {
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

export async function update_agent(agent_id: string, data: AgentUpdate): Promise<AgentResponse> {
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
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/publish`, { method: 'PATCH' });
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

export async function clear_agent_preview(agent_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/preview/clear`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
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

export async function list_instruction_templates(): Promise<InstructionTemplateResponse[]> {
  const res = await fetch(`${API_BASE}/api/v1/instruction-templates`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_instruction_template(template_id: string): Promise<InstructionTemplateResponse> {
  const res = await fetch(`${API_BASE}/api/v1/instruction-templates/${template_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_ai_models(): Promise<AIModelResponse[]> {
  const res = await fetch(`${API_BASE}/api/v1/ai-models`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_model_recommendation(model_id: string, data: ModelRecommendationRequest): Promise<ModelRecommendationResponse> {
  const res = await fetch(`${API_BASE}/api/v1/ai-models/${model_id}/recommend`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_knowledge_files(params: KnowledgeFileListParams): Promise<KnowledgeFileListResponse> {
  const q = new URLSearchParams();
  q.set('agent_id', params.agent_id);
  if (params.page !== undefined) q.set('page', String(params.page));
  if (params.page_size !== undefined) q.set('page_size', String(params.page_size));
  const res = await fetch(`${API_BASE}/api/v1/knowledge-files?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function upload_knowledge_file(agent_id: string, file: File): Promise<KnowledgeFileResponse> {
  const formData = new FormData();
  formData.append('agent_id', agent_id);
  formData.append('file', file);
  const res = await fetch(`${API_BASE}/api/v1/knowledge-files`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_knowledge_file(file_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/knowledge-files/${file_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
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

export async function add_favorite(data: FavoriteCreate): Promise<FavoriteResponse> {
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

export async function list_marketplace_agents(params: MarketplaceAgentListParams = {}): Promise<MarketplaceAgentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/marketplace/agents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_marketplace_agent(agent_id: string): Promise<MarketplaceAgentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/marketplace/agents/${agent_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function install_marketplace_agent(agent_id: string): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/marketplace/agents/${agent_id}/install`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_worklist_items(params: WorklistItemListParams = {}): Promise<WorklistItemListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/worklist?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_worklist_item(data: WorklistItemCreate): Promise<WorklistItemResponse> {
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

export async function update_worklist_item(item_id: string, data: WorklistItemUpdate): Promise<WorklistItemResponse> {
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

export async function update_worklist_item_status(item_id: string, status: WorklistStatus): Promise<WorklistItemResponse> {
  const res = await fetch(`${API_BASE}/api/v1/worklist/${item_id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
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

export async function get_notification_count(): Promise<{ unread_count: number }> {
  const res = await fetch(`${API_BASE}/api/v1/notifications/count`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_notification_read(notification_id: string): Promise<NotificationResponse> {
  const res = await fetch(`${API_BASE}/api/v1/notifications/${notification_id}/read`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_all_notifications_read(): Promise<{ updated_count: number }> {
  const res = await fetch(`${API_BASE}/api/v1/notifications/read-all`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_connectors(params: { category?: string; is_connected?: boolean } = {}): Promise<ConnectorResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/connectors?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function connect_connector(connector_id: string, data: ConnectorConnectRequest): Promise<ConnectorResponse> {
  const res = await fetch(`${API_BASE}/api/v1/connectors/${connector_id}/connect`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${API_BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function global_search(q: string, entity_types?: string[]): Promise<GlobalSearchResponse> {
  const params = new URLSearchParams();
  params.set('q', q);
  if (entity_types && entity_types.length > 0) {
    entity_types.forEach(t => params.append('entity_types', t));
  }
  const res = await fetch(`${API_BASE}/api/v1/search?${params}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}