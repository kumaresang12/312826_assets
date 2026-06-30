import type {
  UserResponse,
  UserUpdateRequest,
  WorkspaceResponse,
  WorkspaceCreateRequest,
  WorkspaceUpdateRequest,
  WorkspaceListResponse,
  ProjectResponse,
  ProjectCreateRequest,
  ProjectUpdateRequest,
  ProjectListResponse,
  ProjectListParams,
  ProjectFileResponse,
  ProjectFileListResponse,
  AgentResponse,
  AgentCreateRequest,
  AgentUpdateRequest,
  AgentListResponse,
  InstructionTemplateResponse,
  InstructionTemplateListResponse,
  InstructionGenerateRequest,
  InstructionImproveRequest,
  InstructionGenerateResponse,
  IntelligenceModelResponse,
  IntelligenceModelListResponse,
  ModelRecommendRequest,
  ModelRecommendResponse,
  PromptExampleResponse,
  PromptExampleCreateRequest,
  PromptExampleUpdateRequest,
  PromptExampleListResponse,
  KnowledgeFileResponse,
  KnowledgeFileListResponse,
  ChatResponse,
  ChatDetailResponse,
  ChatCreateRequest,
  ChatUpdateRequest,
  ChatListResponse,
  ChatListParams,
  MessageResponse,
  MessageCreateRequest,
  MessagePairResponse,
  MessageFeedbackRequest,
  MessageListResponse,
  ConnectorResponse,
  ConnectorCreateRequest,
  ConnectorUpdateRequest,
  ConnectorListResponse,
  ConnectorListParams,
  ConnectorTestResponse,
  FavoriteResponse,
  FavoriteCreateRequest,
  FavoriteListResponse,
  NotificationResponse,
  NotificationListResponse,
  NotificationCountResponse,
  WorklistItemResponse,
  WorklistItemCreateRequest,
  WorklistItemUpdateRequest,
  WorklistItemListResponse,
  WorklistListParams,
  MarketplaceAgentResponse,
  MarketplaceAgentListResponse,
  DashboardStatsResponse,
  ArchiveItemResponse,
  ArchiveListResponse,
  ArchiveListParams,
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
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
export async function list_workspaces(params: { search?: string; page?: number; page_size?: number } = {}): Promise<WorkspaceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/workspaces?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_workspace(data: WorkspaceCreateRequest): Promise<WorkspaceResponse> {
  const res = await fetch(`${API_BASE}/workspaces`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_workspace(workspace_id: string): Promise<WorkspaceResponse> {
  const res = await fetch(`${API_BASE}/workspaces/${workspace_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_workspace(workspace_id: string, data: WorkspaceUpdateRequest): Promise<WorkspaceResponse> {
  const res = await fetch(`${API_BASE}/workspaces/${workspace_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_workspace(workspace_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/workspaces/${workspace_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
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
export async function archive_project(project_id: string): Promise<ProjectResponse> {
  const res = await fetch(`${API_BASE}/projects/${project_id}/archive`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_project_files(params: { project_id: string; file_type?: string; page?: number; page_size?: number }): Promise<ProjectFileListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/project-files?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function upload_project_file(project_id: string, file: File, description?: string): Promise<ProjectFileResponse> {
  const formData = new FormData();
  formData.append('project_id', project_id);
  formData.append('file', file);
  if (description) formData.append('description', description);
  const res = await fetch(`${API_BASE}/project-files`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_project_file(file_id: string): Promise<ProjectFileResponse> {
  const res = await fetch(`${API_BASE}/project-files/${file_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_project_file(file_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/project-files/${file_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_agents(params: { search?: string; workspace_id?: string; status?: string; model_id?: string; sort_by?: string; order?: string; page?: number; page_size?: number } = {}): Promise<AgentListResponse> {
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
export async function publish_agent(agent_id: string): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/agents/${agent_id}/publish`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function clone_agent(agent_id: string): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/agents/${agent_id}/clone`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_instruction_templates(params: { category?: string; page?: number; page_size?: number } = {}): Promise<InstructionTemplateListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/instruction-templates?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_instruction_template(template_id: string): Promise<InstructionTemplateResponse> {
  const res = await fetch(`${API_BASE}/instruction-templates/${template_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function generate_instructions(data: InstructionGenerateRequest): Promise<InstructionGenerateResponse> {
  const res = await fetch(`${API_BASE}/instructions/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function improve_instructions(data: InstructionImproveRequest): Promise<InstructionGenerateResponse> {
  const res = await fetch(`${API_BASE}/instructions/improve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_intelligence_models(params: { capability?: string; page?: number; page_size?: number } = {}): Promise<IntelligenceModelListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/intelligence-models?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_intelligence_model(model_id: string): Promise<IntelligenceModelResponse> {
  const res = await fetch(`${API_BASE}/intelligence-models/${model_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function recommend_intelligence_model(data: ModelRecommendRequest): Promise<ModelRecommendResponse> {
  const res = await fetch(`${API_BASE}/intelligence-models/recommend`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_prompt_examples(params: { agent_id: string; page?: number; page_size?: number }): Promise<PromptExampleListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/prompt-examples?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_prompt_example(data: PromptExampleCreateRequest): Promise<PromptExampleResponse> {
  const res = await fetch(`${API_BASE}/prompt-examples`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_prompt_example(example_id: string): Promise<PromptExampleResponse> {
  const res = await fetch(`${API_BASE}/prompt-examples/${example_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_prompt_example(example_id: string, data: PromptExampleUpdateRequest): Promise<PromptExampleResponse> {
  const res = await fetch(`${API_BASE}/prompt-examples/${example_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_prompt_example(example_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/prompt-examples/${example_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function toggle_prompt_example_visibility(example_id: string): Promise<PromptExampleResponse> {
  const res = await fetch(`${API_BASE}/prompt-examples/${example_id}/toggle-visibility`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_knowledge_files(params: { agent_id: string; file_type?: string; status?: string; page?: number; page_size?: number }): Promise<KnowledgeFileListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/knowledge-files?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function upload_knowledge_file(agent_id: string, file: File): Promise<KnowledgeFileResponse> {
  const formData = new FormData();
  formData.append('agent_id', agent_id);
  formData.append('file', file);
  const res = await fetch(`${API_BASE}/knowledge-files`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_knowledge_file(file_id: string): Promise<KnowledgeFileResponse> {
  const res = await fetch(`${API_BASE}/knowledge-files/${file_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_knowledge_file(file_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/knowledge-files/${file_id}`, { method: 'DELETE' });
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
export async function get_chat(chat_id: string): Promise<ChatDetailResponse> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_chat(chat_id: string, data: ChatUpdateRequest): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_chat(chat_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function archive_chat(chat_id: string): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}/archive`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function clear_chat(chat_id: string): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}/clear`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_messages(params: { chat_id: string; page?: number; page_size?: number }): Promise<MessageListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/messages?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function send_message(data: MessageCreateRequest): Promise<MessagePairResponse> {
  const res = await fetch(`${API_BASE}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_message(message_id: string): Promise<MessageResponse> {
  const res = await fetch(`${API_BASE}/messages/${message_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function copy_message(message_id: string): Promise<{ content: string }> {
  const res = await fetch(`${API_BASE}/messages/${message_id}/copy`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function submit_message_feedback(message_id: string, data: MessageFeedbackRequest): Promise<MessageResponse> {
  const res = await fetch(`${API_BASE}/messages/${message_id}/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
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
export async function create_connector(data: ConnectorCreateRequest): Promise<ConnectorResponse> {
  const res = await fetch(`${API_BASE}/connectors`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_connector(connector_id: string): Promise<ConnectorResponse> {
  const res = await fetch(`${API_BASE}/connectors/${connector_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_connector(connector_id: string, data: ConnectorUpdateRequest): Promise<ConnectorResponse> {
  const res = await fetch(`${API_BASE}/connectors/${connector_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_connector(connector_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/connectors/${connector_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function test_connector(connector_id: string): Promise<ConnectorTestResponse> {
  const res = await fetch(`${API_BASE}/connectors/${connector_id}/test`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_favorites(params: { entity_type?: string; page?: number; page_size?: number } = {}): Promise<FavoriteListResponse> {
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
export async function remove_favorite(favorite_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/favorites/${favorite_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_notifications(params: { is_read?: boolean; page?: number; page_size?: number } = {}): Promise<NotificationListResponse> {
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
export async function get_notification_count(): Promise<NotificationCountResponse> {
  const res = await fetch(`${API_BASE}/notifications/count`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_notification_read(notification_id: string): Promise<NotificationResponse> {
  const res = await fetch(`${API_BASE}/notifications/${notification_id}/read`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_all_notifications_read(): Promise<{ updated_count: number }> {
  const res = await fetch(`${API_BASE}/notifications/read-all`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_worklist_items(params: WorklistListParams = {}): Promise<WorklistItemListResponse> {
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
export async function list_marketplace_agents(params: { search?: string; category?: string; sort_by?: string; order?: string; page?: number; page_size?: number } = {}): Promise<MarketplaceAgentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/marketplace?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_marketplace_agent(agent_id: string): Promise<MarketplaceAgentResponse> {
  const res = await fetch(`${API_BASE}/marketplace/${agent_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function install_marketplace_agent(agent_id: string, workspace_id: string): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/marketplace/${agent_id}/install`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ workspace_id }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_archives(params: ArchiveListParams = {}): Promise<ArchiveListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/archives?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function restore_archive(archive_id: string): Promise<ArchiveItemResponse> {
  const res = await fetch(`${API_BASE}/archives/${archive_id}/restore`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}