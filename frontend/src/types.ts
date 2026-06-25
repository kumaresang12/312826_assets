export const ROLE_OPTIONS = ['buyer', 'seller', 'admin'] as const;
export type Role = typeof ROLE_OPTIONS[number];

export const AGENT_STATUS_OPTIONS = ['draft', 'published', 'archived'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];

export const INSTRUCTION_TEMPLATE_OPTIONS = ['news_digest', 'data_analyst', 'support_agent', 'researcher', 'custom'] as const;
export type InstructionTemplate = typeof INSTRUCTION_TEMPLATE_OPTIONS[number];

export const FILE_TYPE_OPTIONS = ['pdf', 'docx', 'csv', 'txt'] as const;
export type FileType = typeof FILE_TYPE_OPTIONS[number];

export const FILE_STATUS_OPTIONS = ['processing', 'ready', 'failed'] as const;
export type FileStatus = typeof FILE_STATUS_OPTIONS[number];

export const PRICING_TYPE_OPTIONS = ['free', 'one_time', 'subscription'] as const;
export type PricingType = typeof PRICING_TYPE_OPTIONS[number];

export const SUBSCRIPTION_PERIOD_OPTIONS = ['monthly', 'yearly'] as const;
export type SubscriptionPeriod = typeof SUBSCRIPTION_PERIOD_OPTIONS[number];

export const ORDER_STATUS_OPTIONS = ['pending', 'completed', 'cancelled', 'refunded'] as const;
export type OrderStatus = typeof ORDER_STATUS_OPTIONS[number];

export const ACCESS_TYPE_OPTIONS = ['permanent', 'subscription'] as const;
export type AccessType = typeof ACCESS_TYPE_OPTIONS[number];

export const NOTIFICATION_TYPE_OPTIONS = ['sale', 'purchase', 'review', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];

export const WORKLIST_STATUS_OPTIONS = ['pending', 'in_progress', 'completed'] as const;
export type WorklistStatus = typeof WORKLIST_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const SPEED_RATING_OPTIONS = ['slow', 'medium', 'fast'] as const;
export type SpeedRating = typeof SPEED_RATING_OPTIONS[number];

export const COST_TIER_OPTIONS = ['free', 'standard', 'premium'] as const;
export type CostTier = typeof COST_TIER_OPTIONS[number];

export const CHAT_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatRole = typeof CHAT_ROLE_OPTIONS[number];

export const EARNING_STATUS_OPTIONS = ['pending', 'paid'] as const;
export type EarningStatus = typeof EARNING_STATUS_OPTIONS[number];

export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  role: Role;
  job_title: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserCreate {
  email: string;
  full_name: string;
  password: string;
  role?: 'buyer' | 'seller';
  job_title?: string;
}

export interface UserUpdate {
  full_name?: string;
  avatar_url?: string;
  job_title?: string;
}

export interface UserListResponse {
  items: User[];
  pagination: PaginationMeta;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface SessionResponse {
  access_token: string;
  token_type: string;
  expires_at: string;
  user: User;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  agent_count: number;
  created_at: string;
}

export interface CategoryCreate {
  name: string;
  slug: string;
  description?: string;
  icon?: string;
}

export interface CategoryUpdate {
  name?: string;
  description?: string;
  icon?: string;
}

export interface LLMModel {
  id: string;
  name: string;
  provider: string;
  description: string;
  capabilities: string[];
  is_recommended: boolean;
  speed_rating: SpeedRating;
  cost_tier: CostTier;
}

export interface Agent {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  seller_id: string;
  status: AgentStatus;
  instructions: string | null;
  instruction_template: InstructionTemplate | null;
  llm_model_id: string | null;
  prompt_examples: string[];
  completion_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface AgentCreate {
  name: string;
  description?: string;
  icon?: string;
}

export interface AgentUpdate {
  name?: string;
  description?: string;
  icon?: string;
  status?: 'draft' | 'archived';
}

export interface AgentIdentityUpdate {
  name: string;
  description?: string;
  icon?: string;
}

export interface AgentInstructionsUpdate {
  instructions: string;
  instruction_template?: InstructionTemplate;
}

export interface AgentIntelligenceUpdate {
  llm_model_id: string;
  prompt_examples?: string[];
}

export interface KnowledgeFile {
  id: string;
  agent_id: string;
  filename: string;
  file_type: FileType;
  file_size: number;
  status: FileStatus;
  created_at: string;
}

export interface AgentListing {
  id: string;
  agent_id: string;
  pricing_type: PricingType;
  price: number;
  subscription_period: SubscriptionPeriod | null;
  category_id: string | null;
  tags: string[];
  is_featured: boolean;
  published_at: string;
}

export interface AgentDetail {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  seller: User;
  status: AgentStatus;
  instructions: string | null;
  instruction_template: string | null;
  llm_model: LLMModel;
  prompt_examples: string[];
  knowledge_files: KnowledgeFile[];
  listing: AgentListing;
  average_rating: number | null;
  review_count: number;
  sales_count: number;
  completion_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface AgentListResponse {
  items: Agent[];
  pagination: PaginationMeta;
}

export interface AgentListingDetail {
  id: string;
  agent: AgentDetail;
  pricing_type: PricingType;
  price: number;
  subscription_period: string | null;
  category: Category;
  tags: string[];
  is_featured: boolean;
  published_at: string;
}

export interface MarketplaceListResponse {
  items: AgentListingDetail[];
  pagination: PaginationMeta;
}

export interface PreviewChatRequest {
  message: string;
}

export interface PreviewChatResponse {
  response: string;
  response_time_ms: number;
}

export interface AgentPublishRequest {
  pricing_type: PricingType;
  price?: number;
  subscription_period?: SubscriptionPeriod | null;
  category_id?: string;
  tags?: string[];
}

export interface InstructionTemplateItem {
  id: string;
  name: string;
  description: string;
  template_text: string;
}

export interface GenerateInstructionsRequest {
  agent_name: string;
  agent_description: string;
  template?: InstructionTemplate;
}

export interface ImproveInstructionsRequest {
  current_instructions: string;
  improvement_focus?: string;
}

export interface GenerateInstructionsResponse {
  instructions: string;
}

export interface Review {
  id: string;
  agent_id: string;
  user_id: string;
  user: User;
  rating: number;
  comment: string | null;
  created_at: string;
}

export interface ReviewCreate {
  rating: number;
  comment?: string;
}

export interface ReviewListResponse {
  items: Review[];
  pagination: PaginationMeta;
}

export interface Order {
  id: string;
  order_number: string;
  buyer_id: string;
  listing_id: string;
  agent_name: string;
  status: OrderStatus;
  amount: number;
  payment_method: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface OrderCreate {
  listing_id: string;
  payment_method?: string;
}

export interface OrderListResponse {
  items: Order[];
  pagination: PaginationMeta;
}

export interface PurchasedAgent {
  id: string;
  user_id: string;
  agent_id: string;
  agent: AgentDetail;
  order_id: string;
  access_type: AccessType;
  expires_at: string | null;
  is_active: boolean;
  purchased_at: string;
}

export interface PurchasedAgentListResponse {
  items: PurchasedAgent[];
  pagination: PaginationMeta;
}

export interface EarningItem {
  id: string;
  order_id: string;
  agent_name: string;
  amount: number;
  fee: number;
  net_amount: number;
  status: EarningStatus;
  earned_at: string;
}

export interface EarningsResponse {
  total_earnings: number;
  pending_payout: number;
  items: EarningItem[];
  pagination: PaginationMeta;
}

export interface SellerDashboard {
  total_agents: number;
  published_agents: number;
  total_sales: number;
  total_revenue: number;
  average_rating: number | null;
  recent_sales: Order[];
  top_agents: Agent[];
  revenue_by_period: { period: string; amount: number }[];
}

export interface Project {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  chat_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreate {
  name: string;
  description?: string;
}

export interface ProjectUpdate {
  name?: string;
  description?: string;
}

export interface ProjectListResponse {
  items: Project[];
  pagination: PaginationMeta;
}

export interface Chat {
  id: string;
  user_id: string;
  project_id: string | null;
  agent_id: string | null;
  title: string;
  is_archived: boolean;
  message_count: number;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  chat_id: string;
  role: ChatRole;
  content: string;
  response_time_ms: number | null;
  created_at: string;
}

export interface ChatDetail {
  id: string;
  user_id: string;
  project: Project;
  agent: Agent;
  title: string;
  is_archived: boolean;
  messages: ChatMessage[];
  created_at: string;
}

export interface ChatCreate {
  project_id?: string;
  agent_id?: string;
  initial_message?: string;
}

export interface ChatListResponse {
  items: Chat[];
  pagination: PaginationMeta;
}

export interface ChatMessageCreate {
  content: string;
}

export interface Favorite {
  id: string;
  user_id: string;
  agent_id: string;
  agent: Agent;
  created_at: string;
}

export interface FavoriteCreate {
  agent_id: string;
}

export interface FavoriteListResponse {
  items: Favorite[];
  pagination: PaginationMeta;
}

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  action_url: string | null;
  created_at: string;
}

export interface NotificationListResponse {
  items: Notification[];
  pagination: PaginationMeta;
  unread_count: number;
}

export interface WorklistItem {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  status: WorklistStatus;
  priority: Priority;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorklistItemCreate {
  title: string;
  description?: string;
  priority?: Priority;
  due_date?: string;
}

export interface WorklistItemUpdate {
  title?: string;
  description?: string;
  status?: WorklistStatus;
  priority?: Priority;
  due_date?: string;
}

export interface WorklistResponse {
  items: WorklistItem[];
  pagination: PaginationMeta;
}

export interface DashboardResponse {
  recent_chats: Chat[];
  recent_projects: Project[];
  purchased_agents_count: number;
  worklist_pending_count: number;
  suggested_agents: AgentListingDetail[];
}

export interface UserListParams {
  search?: string;
  role?: Role;
  page?: number;
  page_size?: number;
}

export interface AgentListParams {
  search?: string;
  category_id?: string;
  status?: AgentStatus;
  seller_id?: string;
  min_price?: number;
  max_price?: number;
  min_rating?: number;
  sort_by?: 'name' | 'price' | 'rating' | 'created_at' | 'sales_count';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface MarketplaceListParams {
  search?: string;
  category_id?: string;
  min_price?: number;
  max_price?: number;
  min_rating?: number;
  sort_by?: 'relevance' | 'price_low' | 'price_high' | 'rating' | 'newest' | 'popular';
  page?: number;
  page_size?: number;
}

export interface OrderListParams {
  status?: OrderStatus;
  page?: number;
  page_size?: number;
}

export interface ChatListParams {
  project_id?: string;
  archived?: boolean;
  page?: number;
  page_size?: number;
}

export interface WorklistListParams {
  status?: WorklistStatus;
  priority?: Priority;
  page?: number;
  page_size?: number;
}

export interface NotificationListParams {
  unread_only?: boolean;
  page?: number;
  page_size?: number;
}

export interface SellerAgentListParams {
  status?: AgentStatus;
  page?: number;
  page_size?: number;
}

export interface SellerEarningsParams {
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

export interface SellerDashboardParams {
  date_from?: string;
  date_to?: string;
}

export interface PurchasedAgentListParams {
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ReviewListParams {
  page?: number;
  page_size?: number;
}

export interface FavoriteListParams {
  page?: number;
  page_size?: number;
}

export interface ProjectListParams {
  page?: number;
  page_size?: number;
}