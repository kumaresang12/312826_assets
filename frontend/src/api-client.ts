import type {
  AgentResponse,
  AgentListResponse,
  AgentCreateRequest,
  AgentUpdateRequest,
  AgentIdentityRequest,
  AgentInstructionsRequest,
  GenerateInstructionsRequest,
  GeneratedInstructionsResponse,
  AgentIntelligenceRequest,
  ModelRecommendationResponse,
  PreviewChatRequest,
  PreviewChatResponse,
  PublishAgentRequest,
  DocumentResponse,
  DocumentListResponse,
  AIModelListResponse,
  CategoryResponse,
  CategoryListResponse,
  CategoryCreateRequest,
  InstructionTemplateResponse,
  InstructionTemplateListResponse,
  UserResponse,
  UserRegisterRequest,
  UserUpdateRequest,
  LoginRequest,
  AuthResponse,
  OrderResponse,
  OrderListResponse,
  OrderCreateRequest,
  PurchasedAgentResponse,
  PurchasedAgentListResponse,
  ChatRequest,
  ChatResponse,
  ConversationResponse,
  ConversationListResponse,
  ConversationDetailResponse,
  MessageRequest,
  MessagePairResponse,
  ReviewResponse,
  ReviewListResponse,
  ReviewCreateRequest,
  ReviewUpdateRequest,
  SellerDashboardResponse,
  SalesListResponse,
  SellerAnalyticsResponse,
  ProjectResponse,
  ProjectListResponse,
  ProjectCreateRequest,
  ProjectUpdateRequest,
  FavoriteResponse,
  FavoriteListResponse,
  FavoriteCreateRequest,
  NotificationResponse,
  NotificationListResponse,
  NotificationCountResponse,
  RecentChatListResponse,
  WorklistItemResponse,
  WorklistResponse,
  WorklistItemUpdateRequest,
  ConnectorListResponse,
  AgentConnectorResponse,
  AgentConnectorListResponse,
  AgentConnectorCreateRequest,
  AgentListParams,
  OrderListParams,
  ReviewListParams,
  WorklistParams,
  SalesListParams,
  AnalyticsPeriod
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = BASE;

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/api/v1/health`);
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
    body: JSON.stringify(data)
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
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_agent(agent_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function update_agent_identity(agent_id: string, data: AgentIdentityRequest): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/identity`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_agent_instructions(agent_id: string, data: AgentInstructionsRequest): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/instructions`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function generate_agent_instructions(agent_id: string, data: GenerateInstructionsRequest): Promise<GeneratedInstructionsResponse> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/instructions/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_agent_intelligence(agent_id: string, data: AgentIntelligenceRequest): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/intelligence`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_model_recommendation(agent_id: string): Promise<ModelRecommendationResponse> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/intelligence/recommend`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_agent_documents(agent_id: string): Promise<DocumentListResponse> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/knowledge`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function upload_agent_document(agent_id: string, file: File, name?: string): Promise<DocumentResponse> {
  const formData = new FormData();
  formData.append('file', file);
  if (name) formData.append('name', name);
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/knowledge`, {
    method: 'POST',
    body: formData
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_agent_document(agent_id: string, document_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/knowledge/${document_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function preview_agent_chat(agent_id: string, data: PreviewChatRequest): Promise<PreviewChatResponse> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/preview`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function clear_preview_chat(agent_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/preview`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function publish_agent(agent_id: string, data: PublishAgentRequest): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function unpublish_agent(agent_id: string): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/unpublish`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function clone_agent(agent_id: string): Promise<AgentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/clone`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_ai_models(): Promise<AIModelListResponse> {
  const res = await fetch(`${API_BASE}/api/v1/ai-models`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_categories(): Promise<CategoryListResponse> {
  const res = await fetch(`${API_BASE}/api/v1/categories`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_category(data: CategoryCreateRequest): Promise<CategoryResponse> {
  const res = await fetch(`${API_BASE}/api/v1/categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_instruction_templates(): Promise<InstructionTemplateListResponse> {
  const res = await fetch(`${API_BASE}/api/v1/instruction-templates`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_instruction_template(template_id: string): Promise<InstructionTemplateResponse> {
  const res = await fetch(`${API_BASE}/api/v1/instruction-templates/${template_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function register_user(data: UserRegisterRequest): Promise<UserResponse> {
  const res = await fetch(`${API_BASE}/api/v1/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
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
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function login(data: LoginRequest): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function logout(): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/auth/logout`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_orders(params: OrderListParams = {}): Promise<OrderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/orders?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_order(data: OrderCreateRequest): Promise<OrderResponse> {
  const res = await fetch(`${API_BASE}/api/v1/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_order(order_id: string): Promise<OrderResponse> {
  const res = await fetch(`${API_BASE}/api/v1/orders/${order_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function cancel_order(order_id: string): Promise<OrderResponse> {
  const res = await fetch(`${API_BASE}/api/v1/orders/${order_id}/cancel`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_purchased_agents(params: { page?: number; page_size?: number } = {}): Promise<PurchasedAgentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/purchased-agents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_purchased_agent(purchased_agent_id: string): Promise<PurchasedAgentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/purchased-agents/${purchased_agent_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function chat_with_purchased_agent(purchased_agent_id: string, data: ChatRequest): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/api/v1/purchased-agents/${purchased_agent_id}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_conversations(purchased_agent_id: string, params: { page?: number; page_size?: number } = {}): Promise<ConversationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/purchased-agents/${purchased_agent_id}/conversations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_conversation(purchased_agent_id: string): Promise<ConversationResponse> {
  const res = await fetch(`${API_BASE}/api/v1/purchased-agents/${purchased_agent_id}/conversations`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_conversation(conversation_id: string): Promise<ConversationDetailResponse> {
  const res = await fetch(`${API_BASE}/api/v1/conversations/${conversation_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_conversation(conversation_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/conversations/${conversation_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function send_message(conversation_id: string, data: MessageRequest): Promise<MessagePairResponse> {
  const res = await fetch(`${API_BASE}/api/v1/conversations/${conversation_id}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_reviews(params: ReviewListParams = {}): Promise<ReviewListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/reviews?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_review(data: ReviewCreateRequest): Promise<ReviewResponse> {
  const res = await fetch(`${API_BASE}/api/v1/reviews`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_review(review_id: string, data: ReviewUpdateRequest): Promise<ReviewResponse> {
  const res = await fetch(`${API_BASE}/api/v1/reviews/${review_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_review(review_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/reviews/${review_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_seller_dashboard(): Promise<SellerDashboardResponse> {
  const res = await fetch(`${API_BASE}/api/v1/seller/dashboard`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_seller_agents(params: { status?: string; page?: number; page_size?: number } = {}): Promise<AgentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/seller/agents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_seller_sales(params: SalesListParams = {}): Promise<SalesListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/seller/sales?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_seller_analytics(period: AnalyticsPeriod = '30d'): Promise<SellerAnalyticsResponse> {
  const res = await fetch(`${API_BASE}/api/v1/seller/analytics?period=${period}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_projects(params: { search?: string; page?: number; page_size?: number } = {}): Promise<ProjectListResponse> {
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
    body: JSON.stringify(data)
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
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_project(project_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_favorites(params: { page?: number; page_size?: number } = {}): Promise<FavoriteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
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
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function remove_favorite(agent_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/favorites/${agent_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_notifications(params: { unread_only?: boolean; page?: number; page_size?: number } = {}): Promise<NotificationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    if (typeof v === 'boolean') {
      q.set(k, v ? 'true' : 'false');
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${API_BASE}/api/v1/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_notification_count(): Promise<NotificationCountResponse> {
  const res = await fetch(`${API_BASE}/api/v1/notifications/count`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_notification_read(notification_id: string): Promise<NotificationResponse> {
  const res = await fetch(`${API_BASE}/api/v1/notifications/${notification_id}/read`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_all_notifications_read(): Promise<{ marked_count: number }> {
  const res = await fetch(`${API_BASE}/api/v1/notifications/read-all`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_recent_chats(limit: number = 10): Promise<RecentChatListResponse> {
  const res = await fetch(`${API_BASE}/api/v1/chats/recent?limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_archived_chats(params: { page?: number; page_size?: number } = {}): Promise<ConversationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/chats/archived?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function archive_conversation(conversation_id: string): Promise<ConversationResponse> {
  const res = await fetch(`${API_BASE}/api/v1/conversations/${conversation_id}/archive`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist(params: WorklistParams = {}): Promise<WorklistResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/worklist?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_worklist_item(item_id: string, data: WorklistItemUpdateRequest): Promise<WorklistItemResponse> {
  const res = await fetch(`${API_BASE}/api/v1/worklist/${item_id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_connectors(): Promise<ConnectorListResponse> {
  const res = await fetch(`${API_BASE}/api/v1/connectors`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_agent_connectors(agent_id: string): Promise<AgentConnectorListResponse> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/connectors`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function add_agent_connector(agent_id: string, data: AgentConnectorCreateRequest): Promise<AgentConnectorResponse> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/connectors`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function remove_agent_connector(agent_id: string, connector_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/connectors/${connector_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}