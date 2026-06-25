import type {
  AgentResponse,
  AgentCreateRequest,
  AgentUpdateRequest,
  AgentListResponse,
  AgentListParams,
  CategoryResponse,
  CategoryCreateRequest,
  CategoryUpdateRequest,
  CategoryListResponse,
  UserResponse,
  UserUpdateRequest,
  ProjectResponse,
  ProjectCreateRequest,
  ProjectUpdateRequest,
  ProjectListResponse,
  ProjectListParams,
  ChatResponse,
  ChatCreateRequest,
  ChatListResponse,
  ChatListParams,
  MessageResponse,
  MessageCreateRequest,
  FavoriteResponse,
  FavoriteCreateRequest,
  FavoriteListResponse,
  FavoriteListParams,
  NotificationResponse,
  NotificationListResponse,
  NotificationListParams,
  ConnectorResponse,
  ConnectorListResponse,
  ConnectorListParams,
  WorklistItemResponse,
  WorklistItemCreateRequest,
  WorklistItemUpdateRequest,
  WorklistItemListResponse,
  WorklistItemListParams,
  DashboardStatsResponse,
  FileUploadResponse,
  HealthResponse,
  ArchiveChatRequest,
  MarkAllReadResponse,
  AgentDraftResponse,
  AgentDraftCreateRequest,
  AgentDraftListResponse,
  AgentDraftListParams,
  AgentIdentityUpdateRequest,
  AgentInstructionsUpdateRequest,
  GenerateInstructionsRequest,
  ImproveInstructionsRequest,
  GeneratedInstructionsResponse,
  KnowledgeFileResponse,
  KnowledgeFileListResponse,
  DraftProgressResponse,
  InstructionTemplateResponse,
  InstructionTemplateListResponse,
  AgentIconListResponse,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;

export async function get_health(): Promise<HealthResponse> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_agents(params: AgentListParams = {}): Promise<AgentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/agents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_agent(data: AgentCreateRequest): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/agents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_agent(agent_id: string): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/agents/${agent_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_agent(agent_id: string, data: AgentUpdateRequest): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/agents/${agent_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_agent(agent_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/agents/${agent_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_categories(): Promise<CategoryListResponse> {
  const res = await fetch(`${API_BASE}/categories`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_category(data: CategoryCreateRequest): Promise<CategoryResponse> {
  const res = await fetch(`${API_BASE}/categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_category(category_id: string): Promise<CategoryResponse> {
  const res = await fetch(`${API_BASE}/categories/${category_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_category(category_id: string, data: CategoryUpdateRequest): Promise<CategoryResponse> {
  const res = await fetch(`${API_BASE}/categories/${category_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_category(category_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/categories/${category_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_current_user(): Promise<UserResponse> {
  const res = await fetch(`${API_BASE}/users/me`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_current_user(data: UserUpdateRequest): Promise<UserResponse> {
  const res = await fetch(`${API_BASE}/users/me`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_projects(params: ProjectListParams = {}): Promise<ProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_project(data: ProjectCreateRequest): Promise<ProjectResponse> {
  const res = await fetch(`${API_BASE}/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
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
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_project(project_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/projects/${project_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_chats(params: ChatListParams = {}): Promise<ChatListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/chats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_chat(data: ChatCreateRequest): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/chats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_chat(chat_id: string): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_chat(chat_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function archive_chat(chat_id: string, data: ArchiveChatRequest): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}/archive`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function send_message(chat_id: string, data: MessageCreateRequest): Promise<MessageResponse> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_favorites(params: FavoriteListParams = {}): Promise<FavoriteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/favorites?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function add_favorite(data: FavoriteCreateRequest): Promise<FavoriteResponse> {
  const res = await fetch(`${API_BASE}/favorites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function remove_favorite(agent_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/favorites/${agent_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_notifications(params: NotificationListParams = {}): Promise<NotificationListResponse> {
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

export async function mark_all_notifications_read(): Promise<MarkAllReadResponse> {
  const res = await fetch(`${API_BASE}/notifications/read-all`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_connectors(params: ConnectorListParams = {}): Promise<ConnectorListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/connectors?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_connector(connector_id: string): Promise<ConnectorResponse> {
  const res = await fetch(`${API_BASE}/connectors/${connector_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_worklist_items(params: WorklistItemListParams = {}): Promise<WorklistItemListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/worklist?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_worklist_item(data: WorklistItemCreateRequest): Promise<WorklistItemResponse> {
  const res = await fetch(`${API_BASE}/worklist`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_item(item_id: string): Promise<WorklistItemResponse> {
  const res = await fetch(`${API_BASE}/worklist/${item_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_worklist_item(item_id: string, data: WorklistItemUpdateRequest): Promise<WorklistItemResponse> {
  const res = await fetch(`${API_BASE}/worklist/${item_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_worklist_item(item_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/worklist/${item_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function upload_file(file: File, chat_id?: string): Promise<FileUploadResponse> {
  const formData = new FormData();
  formData.append('file', file);
  if (chat_id) formData.append('chat_id', chat_id);
  const res = await fetch(`${API_BASE}/files/upload`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_agent_draft(data: AgentDraftCreateRequest): Promise<AgentDraftResponse> {
  const res = await fetch(`${API_BASE}/agent-drafts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_agent_drafts(params: AgentDraftListParams = {}): Promise<AgentDraftListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/agent-drafts?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_agent_draft(draft_id: string): Promise<AgentDraftResponse> {
  const res = await fetch(`${API_BASE}/agent-drafts/${draft_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_agent_draft(draft_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/agent-drafts/${draft_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function update_agent_identity(draft_id: string, data: AgentIdentityUpdateRequest): Promise<AgentDraftResponse> {
  const res = await fetch(`${API_BASE}/agent-drafts/${draft_id}/identity`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_agent_instructions(draft_id: string, data: AgentInstructionsUpdateRequest): Promise<AgentDraftResponse> {
  const res = await fetch(`${API_BASE}/agent-drafts/${draft_id}/instructions`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function generate_agent_instructions(draft_id: string, data: GenerateInstructionsRequest): Promise<GeneratedInstructionsResponse> {
  const res = await fetch(`${API_BASE}/agent-drafts/${draft_id}/instructions/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function improve_agent_instructions(draft_id: string, data: ImproveInstructionsRequest): Promise<GeneratedInstructionsResponse> {
  const res = await fetch(`${API_BASE}/agent-drafts/${draft_id}/instructions/improve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_agent_knowledge_files(draft_id: string): Promise<KnowledgeFileListResponse> {
  const res = await fetch(`${API_BASE}/agent-drafts/${draft_id}/knowledge`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function upload_knowledge_file(draft_id: string, file: File): Promise<KnowledgeFileResponse> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${API_BASE}/agent-drafts/${draft_id}/knowledge`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_knowledge_file(draft_id: string, file_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/agent-drafts/${draft_id}/knowledge/${file_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_draft_progress(draft_id: string): Promise<DraftProgressResponse> {
  const res = await fetch(`${API_BASE}/agent-drafts/${draft_id}/progress`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_instruction_templates(): Promise<InstructionTemplateListResponse> {
  const res = await fetch(`${API_BASE}/instruction-templates`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_instruction_template(template_id: string): Promise<InstructionTemplateResponse> {
  const res = await fetch(`${API_BASE}/instruction-templates/${template_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_agent_icons(): Promise<AgentIconListResponse> {
  const res = await fetch(`${API_BASE}/agent-icons`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}