export const AGENT_STATUS_OPTIONS = ['draft', 'testing', 'published', 'archived'] as const;
export type AgentStatus = typeof AGENT_STATUS_OPTIONS[number];
export const MODEL_TYPE_OPTIONS = ['gpt-5.4', 'gpt-5.3', 'gpt-40', 'claude-sonnet'] as const;
export type ModelType = typeof MODEL_TYPE_OPTIONS[number];
export const TEMPLATE_TYPE_OPTIONS = ['news_digest', 'data_analyst', 'support_agent', 'researcher', 'custom'] as const;
export type TemplateType = typeof TEMPLATE_TYPE_OPTIONS[number];
export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const WORKLIST_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'failed'] as const;
export type WorklistStatus = typeof WORKLIST_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const FILE_TYPE_OPTIONS = ['pdf', 'docx', 'csv', 'txt'] as const;
export type FileType = typeof FILE_TYPE_OPTIONS[number];
export const PROCESSING_STATUS_OPTIONS = ['pending', 'processing', 'completed', 'failed'] as const;
export type ProcessingStatus = typeof PROCESSING_STATUS_OPTIONS[number];
export interface AgentResponse {
  id: string;
  name: string;
  description: string;
  icon_url: string;
  instructions: string;
  template_type: TemplateType;
  model_type: ModelType;
  status: AgentStatus;
  current_step: number;
  price: number;
  rating: number;
  project_id: string;
  created_at: string;
  updated_at: string;
}
export interface AgentCreateRequest {
  name: string;
  description?: string;
  icon_url?: string;
  instructions?: string;
  template_type?: TemplateType;
  model_type?: ModelType;
  price?: number;
  project_id?: string;
}
export interface AgentUpdateRequest {
  name?: string;
  description?: string;
  icon_url?: string;
  instructions?: string;
  template_type?: TemplateType;
  model_type?: ModelType;
  price?: number;
  current_step?: number;
}
export interface AgentListResponse {
  items: AgentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AgentListParams {
  search?: string;
  status?: AgentStatus;
  model_type?: ModelType;
  template_type?: TemplateType;
  sort_by?: 'name' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AgentTestRequest {
  message: string;
}
export interface AgentTestResponse {
  response: string;
  model_used: string;
  tokens_used: number;
}
export interface KnowledgeFileResponse {
  id: string;
  agent_id: string;
  file_name: string;
  file_type: FileType;
  file_url: string;
  file_size: number;
  processing_status: ProcessingStatus;
  created_at: string;
}
export interface KnowledgeFileCreateRequest {
  agent_id: string;
  file_name: string;
  file_type: FileType;
  file_url: string;
  file_size: number;
}
export interface KnowledgeFileListResponse {
  items: KnowledgeFileResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface KnowledgeFileListParams {
  agent_id: string;
  page?: number;
  page_size?: number;
}
export interface MarketplaceAgentResponse {
  id: string;
  name: string;
  description: string;
  icon_url: string;
  template_type: TemplateType;
  model_type: ModelType;
  price: number;
  rating: number;
  is_favorited: boolean;
  created_at: string;
}
export interface MarketplaceListResponse {
  items: MarketplaceAgentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface MarketplaceListParams {
  search?: string;
  model_type?: ModelType;
  template_type?: TemplateType;
  min_price?: number;
  max_price?: number;
  sort_by?: 'name' | 'price' | 'rating' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface FavoriteResponse {
  id: string;
  agent_id: string;
  agent: AgentResponse;
  created_at: string;
}
export interface FavoriteCreateRequest {
  agent_id: string;
}
export interface FavoriteListResponse {
  items: FavoriteResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface FavoriteListParams {
  page?: number;
  page_size?: number;
}
export interface ProjectResponse {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  agent_count: number;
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
  status?: ProjectStatus;
}
export interface ProjectListResponse {
  items: ProjectResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ProjectListParams {
  search?: string;
  status?: ProjectStatus;
  sort_by?: 'name' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface WorklistItemResponse {
  id: string;
  title: string;
  description: string;
  agent_id: string;
  agent_name: string;
  status: WorklistStatus;
  priority: Priority;
  due_date: string;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface WorklistItemCreateRequest {
  title: string;
  description?: string;
  agent_id: string;
  priority?: Priority;
  due_date?: string;
}
export interface WorklistItemUpdateRequest {
  title?: string;
  description?: string;
  status?: WorklistStatus;
  priority?: Priority;
  due_date?: string;
}
export interface WorklistItemListResponse {
  items: WorklistItemResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface WorklistItemListParams {
  status?: WorklistStatus;
  priority?: Priority;
  agent_id?: string;
  sort_by?: 'created_at' | 'priority' | 'due_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DashboardStatsResponse {
  total_agents: number;
  published_agents: number;
  draft_agents: number;
  total_projects: number;
  pending_tasks: number;
  completed_tasks: number;
  total_favorites: number;
}