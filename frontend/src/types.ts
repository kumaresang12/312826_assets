export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export const AGENT_STATUS_OPTIONS = ['draft', 'published', 'archived'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];

export const PRICING_TYPE_OPTIONS = ['free', 'one_time', 'subscription'] as const;
export type PricingType = typeof PRICING_TYPE_OPTIONS[number];

export const ORDER_STATUS_OPTIONS = ['pending', 'completed', 'cancelled', 'refunded'] as const;
export type OrderStatus = typeof ORDER_STATUS_OPTIONS[number];

export const ACCESS_STATUS_OPTIONS = ['active', 'expired', 'revoked'] as const;
export type AccessStatus = typeof ACCESS_STATUS_OPTIONS[number];

export const MESSAGE_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type MessageRole = typeof MESSAGE_ROLE_OPTIONS[number];

export const NOTIFICATION_TYPE_OPTIONS = ['sale', 'review', 'system', 'agent_published', 'purchase'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];

export const WORKLIST_TYPE_OPTIONS = ['agent_review', 'order_pending', 'document_processing', 'custom'] as const;
export type WorklistType = typeof WORKLIST_TYPE_OPTIONS[number];

export const WORKLIST_STATUS_OPTIONS = ['pending', 'in_progress', 'completed'] as const;
export type WorklistStatus = typeof WORKLIST_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const CONNECTOR_TYPE_OPTIONS = ['database', 'api', 'file_storage', 'webhook'] as const;
export type ConnectorType = typeof CONNECTOR_TYPE_OPTIONS[number];

export const CONNECTOR_STATUS_OPTIONS = ['active', 'inactive', 'error'] as const;
export type ConnectorStatus = typeof CONNECTOR_STATUS_OPTIONS[number];

export const DOCUMENT_STATUS_OPTIONS = ['processing', 'ready', 'failed'] as const;
export type DocumentStatus = typeof DOCUMENT_STATUS_OPTIONS[number];

export const COST_TIER_OPTIONS = ['low', 'medium', 'high'] as const;
export type CostTier = typeof COST_TIER_OPTIONS[number];

export const USER_ROLE_OPTIONS = ['buyer', 'seller', 'both'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];

export const GENERATE_ACTION_OPTIONS = ['generate', 'improve'] as const;
export type GenerateAction = typeof GENERATE_ACTION_OPTIONS[number];

export const SORT_BY_AGENT_OPTIONS = ['created_at', 'name', 'price', 'rating'] as const;
export type SortByAgent = typeof SORT_BY_AGENT_OPTIONS[number];

export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];

export const SORT_BY_REVIEW_OPTIONS = ['created_at', 'rating'] as const;
export type SortByReview = typeof SORT_BY_REVIEW_OPTIONS[number];

export const ANALYTICS_PERIOD_OPTIONS = ['7d', '30d', '90d', '1y'] as const;
export type AnalyticsPeriod = typeof ANALYTICS_PERIOD_OPTIONS[number];

export interface AgentResponse {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  status: AgentStatus;
  instructions: string | null;
  template_id: string | null;
  template_name: string | null;
  model_id: string | null;
  model_name: string | null;
  prompt_examples: string[] | null;
  temperature: number | null;
  max_tokens: number | null;
  price: number | null;
  pricing_type: PricingType | null;
  category_id: string | null;
  category_name: string | null;
  seller_id: string | null;
  seller_name: string | null;
  average_rating: number | null;
  review_count: number | null;
  sales_count: number | null;
  completion_percentage: number | null;
  created_at: string;
  updated_at: string;
  published_at: string | null;
}

export interface AgentListResponse {
  items: AgentResponse[];
  pagination: PaginationMeta;
}

export interface AgentCreateRequest {
  name: string;
  description?: string;
  icon?: string;
  category_id?: string;
}

export interface AgentUpdateRequest {
  name?: string;
  description?: string;
  icon?: string;
  category_id?: string;
  price?: number;
  pricing_type?: PricingType;
}

export interface AgentIdentityRequest {
  name: string;
  description?: string;
  icon?: string;
}

export interface AgentInstructionsRequest {
  instructions: string;
  template_id?: string;
}

export interface GenerateInstructionsRequest {
  template_id?: string;
  action?: GenerateAction;
  current_instructions?: string;
}

export interface GeneratedInstructionsResponse {
  instructions: string;
  template_name: string;
}

export interface AgentIntelligenceRequest {
  model_id: string;
  prompt_examples?: string[];
  temperature?: number;
  max_tokens?: number;
}

export interface ModelRecommendationResponse {
  recommended_model_id: string;
  model_name: string;
  reason: string;
}

export interface PreviewChatRequest {
  message: string;
  conversation_id?: string;
}

export interface PreviewChatResponse {
  conversation_id: string;
  user_message: string;
  agent_response: string;
  response_time_ms: number;
}

export interface PublishAgentRequest {
  price?: number;
  pricing_type?: PricingType;
  category_id?: string;
}

export interface DocumentResponse {
  id: string;
  agent_id: string;
  name: string;
  file_type: string;
  file_size: number;
  status: DocumentStatus;
  created_at: string;
}

export interface DocumentListResponse {
  items: DocumentResponse[];
}

export interface AIModelResponse {
  id: string;
  name: string;
  description: string;
  provider: string;
  capabilities: string[];
  is_recommended: boolean;
  max_tokens: number;
  cost_tier: CostTier;
}

export interface AIModelListResponse {
  items: AIModelResponse[];
}

export interface CategoryResponse {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  agent_count: number;
  created_at: string;
}

export interface CategoryListResponse {
  items: CategoryResponse[];
}

export interface CategoryCreateRequest {
  name: string;
  description?: string;
  icon?: string;
}

export interface InstructionTemplateResponse {
  id: string;
  name: string;
  description: string;
  content: string;
  category: string;
}

export interface InstructionTemplateListResponse {
  items: InstructionTemplateResponse[];
}

export interface UserResponse {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  job_title: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface UserRegisterRequest {
  email: string;
  password: string;
  name: string;
  role?: UserRole;
  job_title?: string;
}

export interface UserUpdateRequest {
  name?: string;
  job_title?: string;
  avatar_url?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: UserResponse;
}

export interface OrderResponse {
  id: string;
  order_number: string;
  agent_id: string;
  agent_name: string;
  buyer_id: string;
  seller_id: string;
  amount: number;
  status: OrderStatus;
  pricing_type: PricingType;
  created_at: string;
  completed_at: string | null;
}

export interface OrderListResponse {
  items: OrderResponse[];
  pagination: PaginationMeta;
}

export interface OrderCreateRequest {
  agent_id: string;
  pricing_plan_id?: string;
}

export interface PurchasedAgentResponse {
  id: string;
  agent_id: string;
  agent_name: string;
  agent_description: string | null;
  agent_icon: string | null;
  order_id: string;
  access_status: AccessStatus;
  usage_count: number;
  last_used_at: string | null;
  purchased_at: string;
  expires_at: string | null;
}

export interface PurchasedAgentListResponse {
  items: PurchasedAgentResponse[];
  pagination: PaginationMeta;
}

export interface ChatRequest {
  message: string;
  conversation_id?: string;
}

export interface ChatResponse {
  conversation_id: string;
  message_id: string;
  user_message: string;
  agent_response: string;
  response_time_ms: number;
  created_at: string;
}

export interface ConversationResponse {
  id: string;
  purchased_agent_id: string;
  agent_name: string;
  title: string;
  message_count: number;
  is_archived: boolean;
  last_message_at: string | null;
  created_at: string;
}

export interface ConversationListResponse {
  items: ConversationResponse[];
  pagination: PaginationMeta;
}

export interface MessageResponse {
  id: string;
  conversation_id: string;
  role: MessageRole;
  content: string;
  created_at: string;
}

export interface ConversationDetailResponse {
  id: string;
  purchased_agent_id: string;
  agent_name: string;
  title: string;
  messages: MessageResponse[];
  created_at: string;
}

export interface MessageRequest {
  content: string;
}

export interface MessagePairResponse {
  user_message: MessageResponse;
  assistant_message: MessageResponse;
  response_time_ms: number;
}

export interface ReviewResponse {
  id: string;
  agent_id: string;
  agent_name: string;
  user_id: string;
  user_name: string;
  rating: number;
  title: string | null;
  content: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReviewListResponse {
  items: ReviewResponse[];
  pagination: PaginationMeta;
}

export interface ReviewCreateRequest {
  agent_id: string;
  rating: number;
  title?: string;
  content?: string;
}

export interface ReviewUpdateRequest {
  rating?: number;
  title?: string;
  content?: string;
}

export interface SellerDashboardResponse {
  total_agents: number;
  published_agents: number;
  draft_agents: number;
  total_sales: number;
  total_revenue: number;
  average_rating: number;
  total_reviews: number;
  recent_sales: OrderResponse[];
  top_agents: AgentResponse[];
}

export interface SalesListResponse {
  items: OrderResponse[];
  pagination: PaginationMeta;
}

export interface RevenueDataPoint {
  date: string;
  revenue: number;
  sales_count: number;
}

export interface AgentPerformance {
  agent_id: string;
  agent_name: string;
  sales_count: number;
  revenue: number;
  average_rating: number;
}

export interface SellerAnalyticsResponse {
  period: string;
  revenue_data: RevenueDataPoint[];
  agent_performance: AgentPerformance[];
}

export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  conversation_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
}

export interface ProjectCreateRequest {
  name: string;
  description?: string;
}

export interface ProjectUpdateRequest {
  name?: string;
  description?: string;
}

export interface FavoriteResponse {
  id: string;
  agent_id: string;
  agent: AgentResponse;
  created_at: string;
}

export interface FavoriteListResponse {
  items: FavoriteResponse[];
  pagination: PaginationMeta;
}

export interface FavoriteCreateRequest {
  agent_id: string;
}

export interface NotificationResponse {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  data: Record<string, unknown>;
  created_at: string;
}

export interface NotificationListResponse {
  items: NotificationResponse[];
  pagination: PaginationMeta;
}

export interface NotificationCountResponse {
  unread_count: number;
}

export interface RecentChatListResponse {
  items: ConversationResponse[];
}

export interface WorklistItemResponse {
  id: string;
  title: string;
  description: string;
  type: WorklistType;
  status: WorklistStatus;
  priority: Priority;
  related_entity_id: string | null;
  related_entity_type: string | null;
  due_date: string | null;
  created_at: string;
}

export interface WorklistItemUpdateRequest {
  status?: WorklistStatus;
  priority?: Priority;
}

export interface WorklistResponse {
  items: WorklistItemResponse[];
  pagination: PaginationMeta;
}

export interface ConnectorResponse {
  id: string;
  name: string;
  type: ConnectorType;
  description: string;
  icon: string;
  config_schema: Record<string, unknown>;
}

export interface ConnectorListResponse {
  items: ConnectorResponse[];
}

export interface AgentConnectorCreateRequest {
  connector_id: string;
  config?: Record<string, unknown>;
}

export interface AgentConnectorResponse {
  id: string;
  agent_id: string;
  connector_id: string;
  connector_name: string;
  connector_type: string;
  status: ConnectorStatus;
  config: Record<string, unknown>;
  created_at: string;
}

export interface AgentConnectorListResponse {
  items: AgentConnectorResponse[];
}

export interface AgentListParams {
  search?: string;
  category_id?: string;
  status?: AgentStatus;
  min_price?: number;
  max_price?: number;
  model_id?: string;
  sort_by?: SortByAgent;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface OrderListParams {
  status?: OrderStatus;
  page?: number;
  page_size?: number;
}

export interface ReviewListParams {
  agent_id?: string;
  rating?: number;
  sort_by?: SortByReview;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface WorklistParams {
  status?: WorklistStatus;
  priority?: Priority;
  page?: number;
  page_size?: number;
}

export interface SalesListParams {
  agent_id?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}