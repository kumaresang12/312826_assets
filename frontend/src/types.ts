export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface AgentResponse {
  id: string;
  name: string;
  description: string;
  category_id: string;
  category_name?: string;
  owner_id?: string;
  owner_name?: string;
  price?: number;
  rating?: number;
  capabilities?: string[];
  icon_url?: string;
  status: 'active' | 'inactive' | 'pending';
  configuration_schema?: Record<string, unknown>;
  is_favorited?: boolean;
  created_at: string;
  updated_at: string;
}
export interface AgentCreateRequest {
  name: string;
  description: string;
  category_id: string;
  price?: number;
  capabilities?: string[];
  icon_url?: string;
  configuration_schema?: Record<string, unknown>;
}
export interface AgentUpdateRequest {
  name?: string;
  description?: string;
  category_id?: string;
  price?: number;
  capabilities?: string[];
  icon_url?: string;
  status?: 'active' | 'inactive' | 'pending';
  configuration_schema?: Record<string, unknown>;
}
export interface AgentListResponse {
  items: AgentResponse[];
  pagination: PaginationMeta;
}
export const AGENT_STATUS_OPTIONS = ['active', 'inactive', 'pending'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];
export interface CategoryResponse {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  agent_count?: number;
  created_at: string;
  updated_at: string;
}
export interface CategoryCreateRequest {
  name: string;
  description?: string;
  icon?: string;
}
export interface CategoryUpdateRequest {
  name?: string;
  description?: string;
  icon?: string;
}
export interface CategoryListResponse {
  items: CategoryResponse[];
}
export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url?: string;
  created_at: string;
}
export interface UserUpdateRequest {
  name?: string;
  role?: string;
  avatar_url?: string;
}
export interface ProjectResponse {
  id: string;
  name: string;
  description?: string;
  chat_count?: number;
  created_at: string;
  updated_at: string;
}
export interface ProjectCreateRequest {
  name: string;
  description?: string;
}
export interface ProjectUpdateRequest {
  name?: string;
  description?: string;
}
export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
}
export interface ChatResponse {
  id: string;
  title: string;
  project_id?: string;
  project_name?: string;
  agent_id?: string;
  agent_name?: string;
  archived: boolean;
  last_message_at?: string;
  created_at: string;
  updated_at: string;
}
export interface ChatCreateRequest {
  project_id?: string;
  agent_id?: string;
  initial_message: string;
}
export interface ChatMessageResponse {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  files?: FileUploadResponse[];
  created_at: string;
}
export interface ChatDetailResponse {
  id: string;
  title: string;
  project_id?: string;
  project_name?: string;
  agent_id?: string;
  agent_name?: string;
  archived: boolean;
  messages: ChatMessageResponse[];
  created_at: string;
  updated_at: string;
}
export interface ChatListResponse {
  items: ChatResponse[];
  pagination: PaginationMeta;
}
export interface ChatMessageCreateRequest {
  content: string;
  file_ids?: string[];
}
export interface FileUploadResponse {
  id: string;
  filename: string;
  content_type: string;
  size: number;
  url?: string;
  created_at: string;
}
export interface FavoriteResponse {
  id: string;
  agent_id: string;
  agent?: AgentResponse;
  created_at: string;
}
export interface FavoriteCreateRequest {
  agent_id: string;
}
export interface FavoriteListResponse {
  items: FavoriteResponse[];
  pagination: PaginationMeta;
}
export interface NotificationResponse {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  read: boolean;
  link?: string;
  created_at: string;
}
export interface NotificationListResponse {
  items: NotificationResponse[];
  pagination: PaginationMeta;
  unread_count: number;
}
export const NOTIFICATION_TYPE_OPTIONS = ['info', 'success', 'warning', 'error'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export interface ActivityItem {
  id: string;
  type: 'chat_created' | 'agent_added' | 'project_created' | 'favorite_added';
  description: string;
  timestamp: string;
}
export interface DashboardStatsResponse {
  total_agents: number;
  active_projects: number;
  total_chats: number;
  favorite_count: number;
  recent_activity?: ActivityItem[];
}
export interface WorklistItemResponse {
  id: string;
  title: string;
  description?: string;
  status: 'pending' | 'in_progress' | 'completed';
  priority: 'low' | 'medium' | 'high' | 'critical';
  due_date?: string;
  is_overdue?: boolean;
  project_id?: string;
  project_name?: string;
  created_at: string;
  updated_at: string;
}
export interface WorklistItemCreateRequest {
  title: string;
  description?: string;
  priority?: 'low' | 'medium' | 'high' | 'critical';
  due_date?: string;
  project_id?: string;
}
export interface WorklistItemUpdateRequest {
  title?: string;
  description?: string;
  status?: 'pending' | 'in_progress' | 'completed';
  priority?: 'low' | 'medium' | 'high' | 'critical';
  due_date?: string;
  project_id?: string;
}
export interface WorklistItemListResponse {
  items: WorklistItemResponse[];
  pagination: PaginationMeta;
}
export const WORKLIST_STATUS_OPTIONS = ['pending', 'in_progress', 'completed'] as const;
export type WorklistStatus = typeof WORKLIST_STATUS_OPTIONS[number];
export const WORKLIST_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type WorklistPriority = typeof WORKLIST_PRIORITY_OPTIONS[number];
export interface ConnectorResponse {
  id: string;
  name: string;
  description?: string;
  type: 'data_source' | 'api' | 'file' | 'database';
  icon_url?: string;
  status: 'available' | 'coming_soon' | 'deprecated';
  configuration_schema?: Record<string, unknown>;
  created_at: string;
}
export interface ConnectorListResponse {
  items: ConnectorResponse[];
  pagination: PaginationMeta;
}
export const CONNECTOR_TYPE_OPTIONS = ['data_source', 'api', 'file', 'database'] as const;
export type ConnectorType = typeof CONNECTOR_TYPE_OPTIONS[number];
export interface HeroContent {
  title: string;
  subtitle: string;
  chat_placeholder: string;
}
export interface ValueProposition {
  id: string;
  title: string;
  description: string;
  icon: string;
}
export interface FeaturedCategoryItem {
  id: string;
  name: string;
  description?: string | null;
  agent_count: number;
  icon?: string | null;
}
export interface MarketplaceHomeResponse {
  hero_content: HeroContent;
  value_propositions: ValueProposition[];
  featured_categories: FeaturedCategoryItem[];
}
export interface FeaturedAgentItem {
  id: string;
  name: string;
  description: string;
  icon: string;
  category_name: string;
  average_rating?: number | null;
  usage_count?: number;
}
export interface FeaturedAgentsResponse {
  items: FeaturedAgentItem[];
}
export interface QuickActionItem {
  id: string;
  title: string;
  description: string;
  icon: string;
  action_type: 'start_chat' | 'browse_category' | 'view_agent';
  action_payload?: Record<string, unknown> | null;
}
export interface QuickActionsResponse {
  items: QuickActionItem[];
}
export interface RecentChatItem {
  id: string;
  title: string;
  preview?: string | null;
  project_id?: string | null;
  project_name?: string | null;
  last_message_at: string;
}
export interface RecentChatsResponse {
  items: RecentChatItem[];
}
export interface ArchivedChatItem {
  id: string;
  title: string;
  project_name?: string | null;
  archived_at: string;
}
export interface ArchivedChatsResponse {
  items: ArchivedChatItem[];
  pagination: PaginationMeta;
}
export interface FeaturedCategoriesResponse {
  categories: FeaturedCategoryItem[];
}
export interface PromotionalCard {
  id: string;
  title: string;
  description: string;
  icon: string;
  action_url?: string | null;
  display_order: number;
}
export interface PromotionalContentResponse {
  cards: PromotionalCard[];
}
export interface MarketplaceAgentItem {
  id: string;
  name: string;
  description: string;
  category_id: string;
  category_name: string;
  pricing_type: 'free' | 'freemium' | 'paid' | 'enterprise';
  average_rating?: number | null;
  review_count?: number;
  usage_count?: number;
  is_favorited?: boolean;
  thumbnail_url?: string | null;
  created_at: string;
}
export interface MarketplaceSearchResponse {
  items: MarketplaceAgentItem[];
  pagination: PaginationMeta;
}
export interface SearchSuggestionItem {
  text: string;
  type: 'agent' | 'category' | 'capability';
  agent_id?: string | null;
}
export interface SearchSuggestionsResponse {
  suggestions: SearchSuggestionItem[];
}
export const PRICING_TYPE_OPTIONS = ['free', 'freemium', 'paid', 'enterprise'] as const;
export type PricingType = typeof PRICING_TYPE_OPTIONS[number];
export const CHAT_MESSAGE_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatMessageRole = typeof CHAT_MESSAGE_ROLE_OPTIONS[number];
export const QUICK_ACTION_TYPE_OPTIONS = ['start_chat', 'browse_category', 'view_agent'] as const;
export type QuickActionType = typeof QUICK_ACTION_TYPE_OPTIONS[number];
export const SUGGESTION_TYPE_OPTIONS = ['agent', 'category', 'capability'] as const;
export type SuggestionType = typeof SUGGESTION_TYPE_OPTIONS[number];