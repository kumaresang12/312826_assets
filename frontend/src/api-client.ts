import type {
  User,
  UserCreate,
  UserUpdate,
  UserListResponse,
  UserListParams,
  LoginRequest,
  SessionResponse,
  Category,
  CategoryCreate,
  CategoryUpdate,
  LLMModel,
  Agent,
  AgentCreate,
  AgentUpdate,
  AgentDetail,
  AgentListResponse,
  AgentListParams,
  AgentIdentityUpdate,
  AgentInstructionsUpdate,
  AgentIntelligenceUpdate,
  KnowledgeFile,
  PreviewChatRequest,
  PreviewChatResponse,
  AgentPublishRequest,
  AgentListing,
  MarketplaceListResponse,
  MarketplaceListParams,
  AgentListingDetail,
  ReviewListResponse,
  ReviewListParams,
  Review,
  ReviewCreate,
  Order,
  OrderCreate,
  OrderListResponse,
  OrderListParams,
  PurchasedAgentListResponse,
  PurchasedAgentListParams,
  PurchasedAgent,
  SellerDashboard,
  SellerDashboardParams,
  SellerAgentListParams,
  EarningsResponse,
  SellerEarningsParams,
  Project,
  ProjectCreate,
  ProjectUpdate,
  ProjectListResponse,
  ProjectListParams,
  Chat,
  ChatCreate,
  ChatDetail,
  ChatListResponse,
  ChatListParams,
  ChatMessage,
  ChatMessageCreate,
  Favorite,
  FavoriteCreate,
  FavoriteListResponse,
  FavoriteListParams,
  NotificationListResponse,
  NotificationListParams,
  Notification,
  WorklistItem,
  WorklistItemCreate,
  WorklistItemUpdate,
  WorklistResponse,
  WorklistListParams,
  DashboardResponse,
  GenerateInstructionsRequest,
  GenerateInstructionsResponse,
  ImproveInstructionsRequest,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = BASE;

function buildParams<T extends object>(params: T): URLSearchParams {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  return q;
}

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/api/v1/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_user(data: UserCreate): Promise<User> {
  const res = await fetch(`${API_BASE}/api/v1/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user(user_id: string): Promise<User> {
  const res = await fetch(`${API_BASE}/api/v1/users/${user_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user(user_id: string, data: UserUpdate): Promise<User> {
  const res = await fetch(`${API_BASE}/api/v1/users/${user_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_user(user_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/users/${user_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function login(data: LoginRequest): Promise<SessionResponse> {
  const res = await fetch(`${API_BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function logout(): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/auth/logout`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_current_user(): Promise<User> {
  const res = await fetch(`${API_BASE}/api/v1/auth/me`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_categories(): Promise<Category[]> {
  const res = await fetch(`${API_BASE}/api/v1/categories`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_category(data: CategoryCreate): Promise<Category> {
  const res = await fetch(`${API_BASE}/api/v1/categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_category(category_id: string): Promise<Category> {
  const res = await fetch(`${API_BASE}/api/v1/categories/${category_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_category(category_id: string, data: CategoryUpdate): Promise<Category> {
  const res = await fetch(`${API_BASE}/api/v1/categories/${category_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_category(category_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/categories/${category_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_llm_models(): Promise<LLMModel[]> {
  const res = await fetch(`${API_BASE}/api/v1/llm-models`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_llm_model(model_id: string): Promise<LLMModel> {
  const res = await fetch(`${API_BASE}/api/v1/llm-models/${model_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_agents(params: AgentListParams = {}): Promise<AgentListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/api/v1/agents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_agent(data: AgentCreate): Promise<Agent> {
  const res = await fetch(`${API_BASE}/api/v1/agents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_agent(agent_id: string): Promise<AgentDetail> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_agent(agent_id: string, data: AgentUpdate): Promise<Agent> {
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

export async function update_agent_identity(agent_id: string, data: AgentIdentityUpdate): Promise<Agent> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/identity`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_agent_instructions(agent_id: string, data: AgentInstructionsUpdate): Promise<Agent> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/instructions`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_agent_intelligence(agent_id: string, data: AgentIntelligenceUpdate): Promise<Agent> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/intelligence`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_agent_knowledge_files(agent_id: string): Promise<KnowledgeFile[]> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/knowledge`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function upload_knowledge_file(agent_id: string, file: File): Promise<KnowledgeFile> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/knowledge`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_knowledge_file(agent_id: string, file_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/knowledge/${file_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function preview_agent_chat(agent_id: string, data: PreviewChatRequest): Promise<PreviewChatResponse> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/preview`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function clear_preview_chat(agent_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/preview/clear`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
}

export async function publish_agent(agent_id: string, data: AgentPublishRequest): Promise<AgentListing> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function clone_agent(agent_id: string): Promise<Agent> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/clone`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_agent_reviews(agent_id: string, params: ReviewListParams = {}): Promise<ReviewListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/reviews?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_review(agent_id: string, data: ReviewCreate): Promise<Review> {
  const res = await fetch(`${API_BASE}/api/v1/agents/${agent_id}/reviews`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_instruction_templates(): Promise<{ id: string; name: string; description: string; template_text: string }[]> {
  const res = await fetch(`${API_BASE}/api/v1/instruction-templates`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function generate_instructions(data: GenerateInstructionsRequest): Promise<GenerateInstructionsResponse> {
  const res = await fetch(`${API_BASE}/api/v1/instructions/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function improve_instructions(data: ImproveInstructionsRequest): Promise<GenerateInstructionsResponse> {
  const res = await fetch(`${API_BASE}/api/v1/instructions/improve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function browse_marketplace(params: MarketplaceListParams = {}): Promise<MarketplaceListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/api/v1/marketplace?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_marketplace_listing(listing_id: string): Promise<AgentListingDetail> {
  const res = await fetch(`${API_BASE}/api/v1/marketplace/${listing_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_orders(params: OrderListParams = {}): Promise<OrderListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/api/v1/orders?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_order(data: OrderCreate): Promise<Order> {
  const res = await fetch(`${API_BASE}/api/v1/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_order(order_id: string): Promise<Order> {
  const res = await fetch(`${API_BASE}/api/v1/orders/${order_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function cancel_order(order_id: string): Promise<Order> {
  const res = await fetch(`${API_BASE}/api/v1/orders/${order_id}/cancel`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_purchased_agents(params: PurchasedAgentListParams = {}): Promise<PurchasedAgentListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/api/v1/library?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_purchased_agent(access_id: string): Promise<PurchasedAgent> {
  const res = await fetch(`${API_BASE}/api/v1/library/${access_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_seller_dashboard(params: SellerDashboardParams = {}): Promise<SellerDashboard> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/api/v1/seller/dashboard?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_seller_agents(params: SellerAgentListParams = {}): Promise<AgentListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/api/v1/seller/agents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_seller_earnings(params: SellerEarningsParams = {}): Promise<EarningsResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/api/v1/seller/earnings?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_projects(params: ProjectListParams = {}): Promise<ProjectListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/api/v1/projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_project(data: ProjectCreate): Promise<Project> {
  const res = await fetch(`${API_BASE}/api/v1/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_project(project_id: string): Promise<Project> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_project(project_id: string, data: ProjectUpdate): Promise<Project> {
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
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/api/v1/chats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_chat(data: ChatCreate): Promise<Chat> {
  const res = await fetch(`${API_BASE}/api/v1/chats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_chat(chat_id: string): Promise<ChatDetail> {
  const res = await fetch(`${API_BASE}/api/v1/chats/${chat_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_chat(chat_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/chats/${chat_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function send_chat_message(chat_id: string, data: ChatMessageCreate): Promise<ChatMessage> {
  const res = await fetch(`${API_BASE}/api/v1/chats/${chat_id}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function archive_chat(chat_id: string): Promise<Chat> {
  const res = await fetch(`${API_BASE}/api/v1/chats/${chat_id}/archive`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_favorites(params: FavoriteListParams = {}): Promise<FavoriteListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/api/v1/favorites?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function add_favorite(data: FavoriteCreate): Promise<Favorite> {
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

export async function list_notifications(params: NotificationListParams = {}): Promise<NotificationListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/api/v1/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_notification_count(): Promise<{ unread_count: number }> {
  const res = await fetch(`${API_BASE}/api/v1/notifications/count`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_notification_read(notification_id: string): Promise<Notification> {
  const res = await fetch(`${API_BASE}/api/v1/notifications/${notification_id}/read`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_all_notifications_read(): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/notifications/read-all`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_worklist_items(params: WorklistListParams = {}): Promise<WorklistResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/api/v1/worklist?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_worklist_item(data: WorklistItemCreate): Promise<WorklistItem> {
  const res = await fetch(`${API_BASE}/api/v1/worklist`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_item(item_id: string): Promise<WorklistItem> {
  const res = await fetch(`${API_BASE}/api/v1/worklist/${item_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_worklist_item(item_id: string, data: WorklistItemUpdate): Promise<WorklistItem> {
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

export async function get_dashboard(): Promise<DashboardResponse> {
  const res = await fetch(`${API_BASE}/api/v1/dashboard`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}