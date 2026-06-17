export const PROJECT_STATUS_OPTIONS = ['active', 'archived', 'draft'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const FRAMEWORK_OPTIONS = ['angular', 'react', 'vue', 'nextjs'] as const;
export type Framework = typeof FRAMEWORK_OPTIONS[number];
export const PIPELINE_STATUS_OPTIONS = ['pending', 'running', 'success', 'failed', 'cancelled'] as const;
export type PipelineStatus = typeof PIPELINE_STATUS_OPTIONS[number];
export const TRIGGER_TYPE_OPTIONS = ['manual', 'push', 'pull_request', 'scheduled'] as const;
export type TriggerType = typeof TRIGGER_TYPE_OPTIONS[number];
export const ENVIRONMENT_TYPE_OPTIONS = ['development', 'staging', 'production'] as const;
export type EnvironmentType = typeof ENVIRONMENT_TYPE_OPTIONS[number];

export interface Project {
  id: string;
  name: string;
  description: string | null;
  framework: Framework;
  node_version: string;
  repository_url: string;
  status: ProjectStatus;
  build_command: string;
  output_directory: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreate {
  name: string;
  description?: string | null;
  framework: Framework;
  node_version: string;
  repository_url: string;
  status?: ProjectStatus;
  build_command: string;
  output_directory: string;
}

export interface ProjectUpdate {
  name?: string;
  description?: string | null;
  framework?: Framework;
  node_version?: string;
  repository_url?: string;
  status?: ProjectStatus;
  build_command?: string;
  output_directory?: string;
}

export interface ProjectListParams {
  search?: string;
  status?: ProjectStatus;
  framework?: Framework;
  sort_by?: 'name' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ProjectListResponse {
  items: Project[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface Pipeline {
  id: string;
  project_id: string;
  project_name: string;
  pipeline_number: string;
  branch: string;
  commit_sha: string;
  commit_message: string | null;
  status: PipelineStatus;
  trigger_type: TriggerType;
  duration_seconds: number | null;
  started_at: string | null;
  finished_at: string | null;
  logs: string | null;
  created_at: string;
  updated_at: string;
}

export interface PipelineCreate {
  project_id: string;
  branch: string;
  commit_sha: string;
  commit_message?: string | null;
  trigger_type?: TriggerType;
}

export interface PipelineListParams {
  project_id?: string;
  status?: PipelineStatus;
  trigger_type?: TriggerType;
  sort_by?: 'created_at' | 'started_at' | 'finished_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface PipelineListResponse {
  items: Pipeline[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface Environment {
  id: string;
  project_id: string;
  project_name: string;
  name: string;
  type: EnvironmentType;
  url: string | null;
  current_version: string | null;
  last_deployed_at: string | null;
  last_deployed_pipeline_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface EnvironmentCreate {
  project_id: string;
  name: string;
  type: EnvironmentType;
  url?: string | null;
}

export interface EnvironmentUpdate {
  name?: string;
  type?: EnvironmentType;
  url?: string | null;
}

export interface EnvironmentListParams {
  project_id?: string;
  type?: EnvironmentType;
  sort_by?: 'name' | 'created_at' | 'last_deployed_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface EnvironmentListResponse {
  items: Environment[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DeployRequest {
  pipeline_id: string;
}