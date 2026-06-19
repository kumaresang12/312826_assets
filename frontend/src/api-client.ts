import type {
  FAQResponse,
  FAQListResponse,
  FAQCreateRequest,
  FAQUpdateRequest,
  SupportGuideResponse,
  SupportGuideListResponse,
  SupportGuideCreateRequest,
  SupportGuideUpdateRequest,
  TaskResponse,
  TaskListResponse,
  TaskStatusUpdateRequest,
  ProjectResponse,
  ProjectListResponse,
  ProjectCreateRequest,
  ProjectUpdateRequest,
  ClientListResponse,
  AgentResponse,
  AgentListResponse,
  AgentCreateRequest,
  AgentUpdateRequest,
  KnowledgeFileResponse,
  KnowledgeFileListResponse,
  AgentPreviewRequest,
  AgentPreviewResponse,
  ChatResponse,
  ChatDetailResponse,
  ChatListResponse,
  ChatCreateRequest,
  ChatUpdateRequest,
  ChatMessageRequest,
  ChatMessageResponse,
  MessageFeedbackRequest,
  MessageFeedbackResponse,
  AIModelListResponse,
  FavoriteResponse,
  FavoriteListResponse,
  FavoriteCreateRequest,
  NotificationResponse,
  NotificationListResponse,
  DashboardStatsResponse,
  MarketplaceAgentListResponse,
  ConnectorListResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  return handleResponse(res);
}
export interface FAQListParams {
  search?: string;
  category?: string;
  is_published?: boolean;
  sort_by?: 'question' | 'category' | 'created_at' | 'view_count';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export async function get_faqs(params: FAQListParams = {}): Promise<FAQListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/faqs?${q}`);
  return handleResponse(res);
}
export async function create_faq(data: FAQCreateRequest): Promise<FAQResponse> {
  const res = await fetch(`${API_BASE}/faqs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function get_faq(id: string): Promise<FAQResponse> {
  const res = await fetch(`${API_BASE}/faqs/${id}`);
  return handleResponse(res);
}
export async function update_faq(id: string, data: FAQUpdateRequest): Promise<FAQResponse> {
  const res = await fetch(`${API_BASE}/faqs/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_faq(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/faqs/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export interface SupportGuideListParams {
  search?: string;
  category?: string;
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
  is_published?: boolean;
  sort_by?: 'title' | 'category' | 'created_at' | 'view_count' | 'difficulty';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export async function get_support_guides(params: SupportGuideListParams = {}): Promise<SupportGuideListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/support-guides?${q}`);
  return handleResponse(res);
}
export async function create_support_guide(data: SupportGuideCreateRequest): Promise<SupportGuideResponse> {
  const res = await fetch(`${API_BASE}/support-guides`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function get_support_guide(id: string): Promise<SupportGuideResponse> {
  const res = await fetch(`${API_BASE}/support-guides/${id}`);
  return handleResponse(res);
}
export async function update_support_guide(id: string, data: SupportGuideUpdateRequest): Promise<SupportGuideResponse> {
  const res = await fetch(`${API_BASE}/support-guides/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_support_guide(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/support-guides/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export interface TaskListParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: 'Review' | 'Approve' | 'Input Required';
  status?: 'Mark as completed' | 'Completed';
  sort_by?: 'project_name' | 'client_name' | 'step_name' | 'task_type' | 'assigned_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export async function get_tasks(params: TaskListParams = {}): Promise<TaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/tasks?${q}`);
  return handleResponse(res);
}
export async function get_task(id: string): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/tasks/${id}`);
  return handleResponse(res);
}
export async function update_task_status(id: string, data: TaskStatusUpdateRequest): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/tasks/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export interface ProjectListParams {
  search?: string;
  client_id?: string;
  status?: 'active' | 'completed' | 'archived';
  sort_by?: 'name' | 'created_at' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export async function get_projects(params: ProjectListParams = {}): Promise<ProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/projects?${q}`);
  return handleResponse(res);
}
export async function create_project(data: ProjectCreateRequest): Promise<ProjectResponse> {
  const res = await fetch(`${API_BASE}/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function get_project(id: string): Promise<ProjectResponse> {
  const res = await fetch(`${API_BASE}/projects/${id}`);
  return handleResponse(res);
}
export async function update_project(id: string, data: ProjectUpdateRequest): Promise<ProjectResponse> {
  const res = await fetch(`${API_BASE}/projects/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_project(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/projects/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export interface ClientListParams {
  search?: string;
  page?: number;
  page_size?: number;
}
export async function get_clients(params: ClientListParams = {}): Promise<ClientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/clients?${q}`);
  return handleResponse(res);
}
export interface AgentListParams {
  search?: string;
  status?: 'draft' | 'published' | 'archived';
  sort_by?: 'name' | 'created_at' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export async function get_agents(params: AgentListParams = {}): Promise<AgentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/agents?${q}`);
  return handleResponse(res);
}
export async function create_agent(data: AgentCreateRequest): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/agents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function get_agent(id: string): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/agents/${id}`);
  return handleResponse(res);
}
export async function update_agent(id: string, data: AgentUpdateRequest): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/agents/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_agent(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/agents/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function publish_agent(id: string): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/agents/${id}/publish`, { method: 'POST' });
  return handleResponse(res);
}
export async function upload_agent_knowledge(id: string, file: File): Promise<KnowledgeFileResponse> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${API_BASE}/agents/${id}/knowledge`, {
    method: 'POST',
    body: formData
  });
  return handleResponse(res);
}
export async function get_agent_knowledge_files(id: string): Promise<KnowledgeFileListResponse> {
  const res = await fetch(`${API_BASE}/agents/${id}/knowledge`);
  return handleResponse(res);
}
export async function delete_agent_knowledge_file(agent_id: string, file_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/agents/${agent_id}/knowledge/${file_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function preview_agent_chat(id: string, data: AgentPreviewRequest): Promise<AgentPreviewResponse> {
  const res = await fetch(`${API_BASE}/agents/${id}/preview`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export interface ChatListParams {
  search?: string;
  project_id?: string;
  is_archived?: boolean;
  sort_by?: 'title' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export async function get_chats(params: ChatListParams = {}): Promise<ChatListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/chats?${q}`);
  return handleResponse(res);
}
export async function create_chat(data: ChatCreateRequest): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/chats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function get_chat(id: string): Promise<ChatDetailResponse> {
  const res = await fetch(`${API_BASE}/chats/${id}`);
  return handleResponse(res);
}
export async function update_chat(id: string, data: ChatUpdateRequest): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/chats/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_chat(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/chats/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function send_chat_message(id: string, data: ChatMessageRequest): Promise<ChatMessageResponse> {
  const res = await fetch(`${API_BASE}/chats/${id}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function submit_message_feedback(chat_id: string, message_id: string, data: MessageFeedbackRequest): Promise<MessageFeedbackResponse> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}/messages/${message_id}/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function get_ai_models(): Promise<AIModelListResponse> {
  const res = await fetch(`${API_BASE}/models`);
  return handleResponse(res);
}
export interface FavoriteListParams {
  type?: 'project' | 'chat' | 'agent';
  page?: number;
  page_size?: number;
}
export async function get_favorites(params: FavoriteListParams = {}): Promise<FavoriteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/favorites?${q}`);
  return handleResponse(res);
}
export async function add_favorite(data: FavoriteCreateRequest): Promise<FavoriteResponse> {
  const res = await fetch(`${API_BASE}/favorites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function remove_favorite(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/favorites/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export interface NotificationListParams {
  is_read?: boolean;
  page?: number;
  page_size?: number;
}
export async function get_notifications(params: NotificationListParams = {}): Promise<NotificationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/notifications?${q}`);
  return handleResponse(res);
}
export async function mark_notification_read(id: string): Promise<NotificationResponse> {
  const res = await fetch(`${API_BASE}/notifications/${id}/read`, { method: 'PATCH' });
  return handleResponse(res);
}
export async function mark_all_notifications_read(): Promise<{ updated_count: number }> {
  const res = await fetch(`${API_BASE}/notifications/read-all`, { method: 'PATCH' });
  return handleResponse(res);
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  return handleResponse(res);
}
export interface MarketplaceAgentListParams {
  search?: string;
  category?: string;
  sort_by?: 'name' | 'rating' | 'downloads' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export async function get_marketplace_agents(params: MarketplaceAgentListParams = {}): Promise<MarketplaceAgentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/marketplace/agents?${q}`);
  return handleResponse(res);
}
export async function install_marketplace_agent(id: string): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/marketplace/agents/${id}/install`, { method: 'POST' });
  return handleResponse(res);
}
export async function get_connectors(): Promise<ConnectorListResponse> {
  const res = await fetch(`${API_BASE}/connectors`);
  return handleResponse(res);
}