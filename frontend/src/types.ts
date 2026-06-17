export interface PipelineResponse {
  id: string;
  name: string;
  description: string | null;
  repository_url: string;
  branch: string;
  build_command: string;
  test_command: string;
  environment_id: string | null;
  environment_name: string | null;
  auto_deploy: boolean;
  status: PipelineStatus;
  last_run_at: string | null;
  last_build_status: BuildStatus | null;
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
  environment_id?: string;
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
export interface BuildResponse {
  id: string;
  pipeline_id: string;
  pipeline_name: string;
  build_number: number;
  branch: string;
  commit_sha: string | null;
  commit_message: string | null;
  status: BuildStatus;
  started_at: string | null;
  finished_at: string | null;
  duration_seconds: number | null;
  logs: string | null;
  created_at: string;
  updated_at: string;
}
export interface EnvironmentResponse {
  id: string;
  name: string;
  description: string | null;
  type: EnvironmentType;
  url: string;
  variables: Record<string, string> | null;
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
export const PIPELINE_STATUS_OPTIONS = ['active', 'inactive', 'failed', 'running'] as const;
export type PipelineStatus = typeof PIPELINE_STATUS_OPTIONS[number];
export const BUILD_STATUS_OPTIONS = ['pending', 'running', 'success', 'failed', 'cancelled'] as const;
export type BuildStatus = typeof BUILD_STATUS_OPTIONS[number];
export const ENVIRONMENT_TYPE_OPTIONS = ['development', 'staging', 'production'] as const;
export type EnvironmentType = typeof ENVIRONMENT_TYPE_OPTIONS[number];
export interface PipelineListParams {
  search?: string;
  status?: PipelineStatus;
  environment_id?: string;
  sort_by?: string;
  order?: string;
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
export interface BuildListParams {
  pipeline_id?: string;
  status?: BuildStatus;
  sort_by?: string;
  order?: string;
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
export interface EnvironmentListParams {
  search?: string;
  type?: EnvironmentType;
  sort_by?: string;
  order?: string;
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
export interface TriggerBuildInput {
  branch?: string;
  commit_sha?: string;
}