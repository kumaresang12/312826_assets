export const CRITICALITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Criticality = typeof CRITICALITY_OPTIONS[number];
export const APPLICATION_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'failed', 'rolled_back'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const WAVE_STATUS_OPTIONS = ['planned', 'in_progress', 'completed', 'on_hold'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];
export const DEPLOYMENT_STATUS_OPTIONS = ['pending', 'building', 'deploying', 'succeeded', 'failed', 'rolled_back'] as const;
export type DeploymentStatus = typeof DEPLOYMENT_STATUS_OPTIONS[number];
export const ENVIRONMENT_OPTIONS = ['dev', 'staging', 'production'] as const;
export type Environment = typeof ENVIRONMENT_OPTIONS[number];
export const DEPLOYMENT_STRATEGY_OPTIONS = ['rolling', 'blue_green', 'canary'] as const;
export type DeploymentStrategy = typeof DEPLOYMENT_STRATEGY_OPTIONS[number];
export interface Application {
  id: string;
  name: string;
  description: string | null;
  criticality: Criticality;
  status: ApplicationStatus;
  source_environment: string | null;
  repository_url: string | null;
  wave_id: string | null;
  wave_name: string | null;
  team_owner: string | null;
  tech_stack: string | null;
  ecr_repository: string | null;
  helm_chart_path: string | null;
  created_at: string;
  updated_at: string;
}
export interface ApplicationCreate {
  name: string;
  description?: string;
  criticality: Criticality;
  source_environment?: string;
  repository_url?: string;
  wave_id?: string | null;
  team_owner?: string;
  tech_stack?: string;
}
export interface ApplicationUpdate {
  name?: string;
  description?: string;
  criticality?: Criticality;
  status?: ApplicationStatus;
  source_environment?: string;
  repository_url?: string;
  wave_id?: string | null;
  team_owner?: string;
  tech_stack?: string;
  ecr_repository?: string;
  helm_chart_path?: string;
}
export interface ApplicationListParams {
  search?: string;
  wave_id?: string;
  status?: ApplicationStatus;
  criticality?: Criticality;
  sort_by?: 'name' | 'criticality' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ApplicationListResponse {
  items: Application[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface Wave {
  id: string;
  name: string;
  description: string | null;
  start_date: string;
  end_date: string;
  status: WaveStatus;
  application_count: number;
  created_at: string;
  updated_at: string;
}
export interface WaveDetail {
  id: string;
  name: string;
  description: string | null;
  start_date: string;
  end_date: string;
  status: WaveStatus;
  applications: Application[];
  application_count: number;
  created_at: string;
  updated_at: string;
}
export interface WaveCreate {
  name: string;
  description?: string;
  start_date: string;
  end_date: string;
}
export interface WaveUpdate {
  name?: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  status?: WaveStatus;
}
export interface WaveListParams {
  status?: WaveStatus;
  sort_by?: 'name' | 'start_date' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface WaveListResponse {
  items: Wave[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface Deployment {
  id: string;
  application_id: string;
  application_name: string;
  environment: Environment;
  status: DeploymentStatus;
  image_tag: string;
  commit_sha: string | null;
  deployment_strategy: DeploymentStrategy;
  pipeline_execution_id: string | null;
  build_logs_url: string | null;
  started_at: string | null;
  completed_at: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}
export interface DeploymentCreate {
  application_id: string;
  environment: Environment;
  image_tag: string;
  commit_sha?: string;
  deployment_strategy?: DeploymentStrategy;
}
export interface DeploymentListParams {
  application_id?: string;
  status?: DeploymentStatus;
  environment?: Environment;
  sort_by?: 'created_at' | 'status' | 'environment';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DeploymentListResponse {
  items: Deployment[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_applications: number;
  migrated_applications: number;
  in_progress_applications: number;
  pending_applications: number;
  failed_applications: number;
  total_waves: number;
  active_waves: number;
  completed_waves: number;
  total_deployments: number;
  successful_deployments: number;
  failed_deployments: number;
  recent_deployments: Deployment[];
}