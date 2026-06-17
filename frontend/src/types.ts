export const PIPELINE_STATUS_OPTIONS = ['active', 'inactive', 'failed', 'running'] as const;
export type PipelineStatus = typeof PIPELINE_STATUS_OPTIONS[number];
export const BUILD_STATUS_OPTIONS = ['pending', 'running', 'success', 'failed', 'cancelled'] as const;
export type BuildStatus = typeof BUILD_STATUS_OPTIONS[number];
export const ENVIRONMENT_TYPE_OPTIONS = ['development', 'staging', 'production'] as const;
export type EnvironmentType = typeof ENVIRONMENT_TYPE_OPTIONS[number];
export interface PipelineResponse {
  id: string;
  name: string;
  description: string | null;
  repository_url: string;
  branch: string;
  build_command: string;
  test_command: string;
  environment_id: string;
  environment_name: string;
  status: PipelineStatus;
  auto_deploy: boolean;
  last_run_at: string | null;
  total_builds: number;
  success_rate: number;
  created_at: string;
  updated_at: string;
}
export interface PipelineCreate {
  name: string;
  description?: string;
  repository_url: string;
  branch: string;
  build_command?: string;
  test_command?: string;
  environment_id: string;
  auto_deploy?: boolean;
}
export interface PipelineUpdate {
  name?: string;
  description?: string;
  repository_url?: string;
  branch?: string;
  build_command?: string;
  test_command?: string;
  environment_id?: string;
  auto_deploy?: boolean;
  status?: 'active' | 'inactive';
}
export interface PipelineListParams {
  search?: string;
  status?: PipelineStatus;
  environment_id?: string;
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
  total_pages: number;
}
export interface BuildResponse {
  id: string;
  build_number: string;
  pipeline_id: string;
  pipeline_name: string;
  branch: string;
  commit_sha: string | null;
  status: BuildStatus;
  duration_seconds: number | null;
  started_at: string | null;
  finished_at: string | null;
  logs: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}
export interface BuildListParams {
  pipeline_id?: string;
  status?: BuildStatus;
  sort_by?: 'created_at' | 'duration' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface BuildListResponse {
  items: BuildResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TriggerPipelineInput {
  branch?: string;
  parameters?: Record<string, string>;
}
export interface EnvironmentResponse {
  id: string;
  name: string;
  description: string | null;
  type: EnvironmentType;
  url: string;
  variables: Record<string, string>;
  pipeline_count: number;
  created_at: string;
  updated_at: string;
}
export interface EnvironmentCreate {
  name: string;
  description?: string;
  type: EnvironmentType;
  url: string;
  variables?: Record<string, string>;
}
export interface EnvironmentUpdate {
  name?: string;
  description?: string;
  type?: EnvironmentType;
  url?: string;
  variables?: Record<string, string>;
}
export interface EnvironmentListParams {
  search?: string;
  type?: EnvironmentType;
  sort_by?: 'name' | 'created_at' | 'type';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface EnvironmentListResponse {
  items: EnvironmentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_pipelines: number;
  active_pipelines: number;
  total_builds_today: number;
  success_rate: number;
  running_builds: number;
  failed_builds_today: number;
  recent_builds: BuildResponse[];
}