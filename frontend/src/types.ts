export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface PipelineRequest {
  name: string;
  description?: string;
  repository: string;
  branch?: string;
  workflow_file: string;
  status?: PipelineStatus;
  auto_deploy?: boolean;
}

export interface PipelineResponse {
  id: string;
  name: string;
  description: string | null;
  repository: string;
  branch: string;
  workflow_file: string;
  status: PipelineStatus;
  auto_deploy: boolean;
  last_execution_at: string | null;
  execution_count: number;
  created_at: string;
  updated_at: string;
}

export interface ExecutionRequest {
  pipeline_id: string;
  trigger: ExecutionTrigger;
  branch?: string;
  commit_sha?: string;
  tag?: string;
}

export interface ExecutionResponse {
  id: string;
  pipeline_id: string;
  execution_number: string;
  trigger: ExecutionTrigger;
  status: ExecutionStatus;
  branch: string | null;
  commit_sha: string | null;
  tag: string | null;
  started_at: string;
  completed_at: string | null;
  duration_seconds: number | null;
  build_logs: string | null;
  created_at: string;
  updated_at: string;
}

export interface DeploymentResponse {
  id: string;
  pipeline_id: string;
  environment: DeploymentEnvironment;
  version: string;
  image_tag: string;
  status: DeploymentStatus;
  replicas: number;
  deployed_at: string;
  health_check_url: string | null;
  rollback_target: string | null;
  created_at: string;
  updated_at: string;
}

export interface PipelineListParams {
  search?: string;
  status?: PipelineStatus;
  sort_by?: 'name' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ExecutionListParams {
  pipeline_id?: string;
  status?: ExecutionStatus;
  trigger?: ExecutionTrigger;
  sort_by?: 'started_at' | 'duration';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface DeploymentListParams {
  environment?: DeploymentEnvironment;
  status?: DeploymentStatus;
  sort_by?: 'deployed_at' | 'version';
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

export interface ExecutionListResponse {
  items: ExecutionResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DeploymentListResponse {
  items: DeploymentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface HealthResponse {
  status: string;
}

export const PIPELINE_STATUS_OPTIONS = ['active', 'inactive', 'draft'] as const;
export type PipelineStatus = typeof PIPELINE_STATUS_OPTIONS[number];

export const EXECUTION_STATUS_OPTIONS = ['pending', 'running', 'success', 'failed', 'cancelled'] as const;
export type ExecutionStatus = typeof EXECUTION_STATUS_OPTIONS[number];

export const EXECUTION_TRIGGER_OPTIONS = ['push', 'tag', 'manual'] as const;
export type ExecutionTrigger = typeof EXECUTION_TRIGGER_OPTIONS[number];

export const DEPLOYMENT_ENVIRONMENT_OPTIONS = ['blue', 'green'] as const;
export type DeploymentEnvironment = typeof DEPLOYMENT_ENVIRONMENT_OPTIONS[number];

export const DEPLOYMENT_STATUS_OPTIONS = ['active', 'inactive', 'failed'] as const;
export type DeploymentStatus = typeof DEPLOYMENT_STATUS_OPTIONS[number];

export type CreatePipelineInput = Omit<PipelineResponse, 'id' | 'last_execution_at' | 'execution_count' | 'created_at' | 'updated_at'>;
export type UpdatePipelineInput = Omit<PipelineResponse, 'id' | 'last_execution_at' | 'execution_count' | 'created_at' | 'updated_at'>;
export type CreateExecutionInput = ExecutionRequest;