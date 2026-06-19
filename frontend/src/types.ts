export const RESOURCE_TYPE_OPTIONS = ['network', 'compute', 'storage', 'security'] as const;
export type ResourceType = typeof RESOURCE_TYPE_OPTIONS[number];
export const RESOURCE_STATUS_OPTIONS = ['provisioning', 'active', 'failed', 'terminated'] as const;
export type ResourceStatus = typeof RESOURCE_STATUS_OPTIONS[number];
export const ENVIRONMENT_OPTIONS = ['development', 'staging', 'production'] as const;
export type Environment = typeof ENVIRONMENT_OPTIONS[number];
export const PIPELINE_STATUS_OPTIONS = ['idle', 'running', 'success', 'failed'] as const;
export type PipelineStatus = typeof PIPELINE_STATUS_OPTIONS[number];
export const IAC_FRAMEWORK_OPTIONS = ['terraform', 'pulumi', 'cloudformation'] as const;
export type IacFramework = typeof IAC_FRAMEWORK_OPTIONS[number];
export const EXECUTION_STATUS_OPTIONS = ['pending', 'running', 'success', 'failed', 'cancelled'] as const;
export type ExecutionStatus = typeof EXECUTION_STATUS_OPTIONS[number];
export interface ResourceResponse {
  id: string;
  name: string;
  resource_type: ResourceType;
  environment: Environment;
  status: ResourceStatus;
  description: string;
  configuration: Record<string, unknown>;
  tags: string[];
  created_at: string;
  updated_at: string;
}
export interface ResourceCreate {
  name: string;
  resource_type: ResourceType;
  environment: Environment;
  description?: string;
  configuration: Record<string, unknown>;
  tags?: string[];
}
export interface ResourceUpdate {
  name?: string;
  description?: string;
  configuration?: Record<string, unknown>;
  tags?: string[];
  status?: ResourceStatus;
}
export interface ResourceListParams {
  search?: string;
  resource_type?: ResourceType;
  status?: ResourceStatus;
  environment?: Environment;
  sort_by?: 'name' | 'created_at' | 'resource_type' | 'status';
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
export interface PipelineResponse {
  id: string;
  name: string;
  description: string;
  target_environment: Environment;
  iac_framework: IacFramework;
  repository_url: string;
  auto_deploy: boolean;
  status: PipelineStatus;
  last_run_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface PipelineCreate {
  name: string;
  description?: string;
  target_environment: Environment;
  iac_framework: IacFramework;
  repository_url?: string;
  auto_deploy?: boolean;
}
export interface PipelineUpdate {
  name?: string;
  description?: string;
  target_environment?: Environment;
  repository_url?: string;
  auto_deploy?: boolean;
}
export interface PipelineListParams {
  search?: string;
  status?: PipelineStatus;
  environment?: Environment;
  sort_by?: 'name' | 'created_at' | 'last_run_at' | 'status';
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
export interface ExecutionResponse {
  id: string;
  execution_number: string;
  pipeline_id: string;
  pipeline_name: string;
  status: ExecutionStatus;
  started_at: string;
  finished_at: string | null;
  duration_seconds: number | null;
  logs: string | null;
  created_at: string;
  updated_at: string;
}
export interface ExecutionListParams {
  pipeline_id?: string;
  status?: ExecutionStatus;
  sort_by?: 'started_at' | 'finished_at' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ExecutionListResponse {
  items: ExecutionResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardSummary {
  total_resources: number;
  active_resources: number;
  failed_resources: number;
  total_pipelines: number;
  running_pipelines: number;
  recent_executions: ExecutionResponse[];
  resources_by_type: {
    network: number;
    compute: number;
    storage: number;
    security: number;
  };
}