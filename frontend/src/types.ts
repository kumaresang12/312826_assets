export const RESOURCE_TYPE_OPTIONS = ['compute', 'storage', 'network', 'security'] as const;
export type ResourceType = typeof RESOURCE_TYPE_OPTIONS[number];
export const RESOURCE_STATUS_OPTIONS = ['provisioning', 'active', 'failed', 'decommissioned'] as const;
export type ResourceStatus = typeof RESOURCE_STATUS_OPTIONS[number];
export const MIGRATION_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'failed', 'rolled_back'] as const;
export type MigrationStatus = typeof MIGRATION_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const PIPELINE_STATUS_OPTIONS = ['idle', 'running', 'succeeded', 'failed'] as const;
export type PipelineStatus = typeof PIPELINE_STATUS_OPTIONS[number];
export const IAC_TOOL_OPTIONS = ['terraform', 'pulumi', 'cloudformation', 'ansible'] as const;
export type IacTool = typeof IAC_TOOL_OPTIONS[number];
export const ENVIRONMENT_OPTIONS = ['development', 'staging', 'production'] as const;
export type Environment = typeof ENVIRONMENT_OPTIONS[number];
export interface ResourceResponse {
  id: string;
  name: string;
  resource_type: ResourceType;
  region: string;
  status: ResourceStatus;
  configuration: Record<string, unknown>;
  tags: Record<string, string> | null;
  description: string | null;
  created_at: string;
  updated_at: string;
}
export interface ResourceCreate {
  name: string;
  resource_type: ResourceType;
  region: string;
  configuration: Record<string, unknown>;
  tags?: Record<string, string> | null;
  description?: string | null;
}
export interface ResourceUpdate {
  name?: string;
  configuration?: Record<string, unknown>;
  tags?: Record<string, string> | null;
  description?: string | null;
  status?: ResourceStatus;
}
export interface ResourceListParams {
  resource_type?: ResourceType;
  status?: ResourceStatus;
  search?: string;
  sort_by?: 'name' | 'resource_type' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ResourceListResponse {
  items: ResourceResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface MigrationResponse {
  id: string;
  migration_number: string;
  name: string;
  source_component: string;
  target_resource_id: string;
  target_resource_name: string;
  status: MigrationStatus;
  priority: Priority;
  progress_percent: number;
  scheduled_at: string | null;
  started_at: string | null;
  completed_at: string | null;
  data_size_gb: number | null;
  notes: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}
export interface MigrationCreate {
  name: string;
  source_component: string;
  target_resource_id: string;
  priority: Priority;
  scheduled_at?: string | null;
  data_size_gb?: number | null;
  notes?: string | null;
}
export interface MigrationUpdate {
  name?: string;
  priority?: Priority;
  scheduled_at?: string | null;
  notes?: string | null;
}
export interface MigrationListParams {
  status?: MigrationStatus;
  priority?: Priority;
  search?: string;
  sort_by?: 'name' | 'status' | 'priority' | 'scheduled_at' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface MigrationListResponse {
  items: MigrationResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface PipelineResponse {
  id: string;
  name: string;
  repository_url: string;
  branch: string;
  iac_tool: IacTool;
  status: PipelineStatus;
  auto_trigger: boolean;
  environment: Environment;
  description: string | null;
  last_run_at: string | null;
  run_count: number;
  created_at: string;
  updated_at: string;
}
export interface PipelineCreate {
  name: string;
  repository_url: string;
  branch: string;
  iac_tool: IacTool;
  auto_trigger?: boolean;
  environment?: Environment;
  description?: string | null;
}
export interface PipelineUpdate {
  name?: string;
  branch?: string;
  auto_trigger?: boolean;
  environment?: Environment;
  description?: string | null;
}
export interface PipelineListParams {
  status?: PipelineStatus;
  search?: string;
  sort_by?: 'name' | 'status' | 'last_run_at' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PipelineListResponse {
  items: PipelineResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardStats {
  total_resources: number;
  active_resources: number;
  total_migrations: number;
  pending_migrations: number;
  in_progress_migrations: number;
  completed_migrations: number;
  failed_migrations: number;
  total_pipelines: number;
  running_pipelines: number;
}