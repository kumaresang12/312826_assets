export const WAVE_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed', 'blocked'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];
export const APPLICATION_STATUS_OPTIONS = ['pending', 'migrating', 'validating', 'completed', 'failed', 'rolled_back'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const DATABASE_TYPE_OPTIONS = ['oracle', 'postgresql', 'mysql', 'mongodb', 'sql_server'] as const;
export type DatabaseType = typeof DATABASE_TYPE_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high', 'very_high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const DEPLOYMENT_TYPE_OPTIONS = ['blue_green', 'canary', 'rolling', 'parallel'] as const;
export type DeploymentType = typeof DEPLOYMENT_TYPE_OPTIONS[number];
export const DEPLOYMENT_STATUS_OPTIONS = ['pending', 'running', 'success', 'failed', 'rolled_back'] as const;
export type DeploymentStatus = typeof DEPLOYMENT_STATUS_OPTIONS[number];
export const ENVIRONMENT_OPTIONS = ['development', 'staging', 'production'] as const;
export type Environment = typeof ENVIRONMENT_OPTIONS[number];
export const TARGET_PLATFORM_OPTIONS = ['azure', 'aws'] as const;
export type TargetPlatform = typeof TARGET_PLATFORM_OPTIONS[number];
export interface WaveResponse {
  id: string;
  wave_number: number;
  name: string;
  description: string | null;
  start_date: string;
  end_date: string;
  status: WaveStatus;
  application_count: number;
  completed_count: number;
  created_at: string;
  updated_at: string;
}
export interface WaveCreate {
  wave_number: number;
  name: string;
  description?: string;
  start_date: string;
  end_date: string;
  status?: WaveStatus;
}
export interface WaveUpdate {
  name?: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  status?: WaveStatus;
}
export interface ApplicationResponse {
  id: string;
  app_code: string;
  name: string;
  description: string | null;
  database_type: DatabaseType;
  data_size_gb: number;
  complexity: Complexity;
  deployment_strategy: DeploymentType;
  dependencies: string[];
  wave_id: string;
  wave_name: string;
  status: ApplicationStatus;
  target_platform: TargetPlatform;
  rto_hours: number;
  rpo_minutes: number;
  last_deployment_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ApplicationCreate {
  app_code: string;
  name: string;
  description?: string;
  database_type: DatabaseType;
  data_size_gb: number;
  complexity?: Complexity;
  deployment_strategy?: DeploymentType;
  dependencies?: string[];
  wave_id: string;
  target_platform?: TargetPlatform;
  rto_hours?: number;
  rpo_minutes?: number;
}
export interface ApplicationUpdate {
  name?: string;
  description?: string;
  data_size_gb?: number;
  complexity?: Complexity;
  deployment_strategy?: DeploymentType;
  dependencies?: string[];
  wave_id?: string;
  status?: ApplicationStatus;
  target_platform?: TargetPlatform;
  rto_hours?: number;
  rpo_minutes?: number;
}
export interface ApplicationListParams {
  wave_id?: string;
  status?: string;
  database_type?: string;
  complexity?: string;
  search?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface ApplicationListResponse {
  items: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DeploymentResponse {
  id: string;
  deployment_number: string;
  application_id: string;
  application_name: string;
  app_code: string;
  deployment_type: DeploymentType;
  environment: Environment;
  version: string | null;
  status: DeploymentStatus;
  notes: string | null;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  duration_minutes: number | null;
  created_at: string;
  updated_at: string;
}
export interface DeploymentCreate {
  application_id: string;
  deployment_type: DeploymentType;
  environment: Environment;
  version?: string;
  notes?: string;
}
export interface DeploymentUpdate {
  status?: DeploymentStatus;
  notes?: string;
  error_message?: string;
}
export interface DeploymentListParams {
  application_id?: string;
  status?: string;
  deployment_type?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface DeploymentListResponse {
  items: DeploymentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface WaveSummary {
  wave_id: string;
  wave_number: number;
  wave_name: string;
  status: string;
  application_count: number;
  completed_count: number;
  progress_percent: number;
}
export interface DashboardSummary {
  total_applications: number;
  completed_migrations: number;
  in_progress_migrations: number;
  pending_migrations: number;
  failed_migrations: number;
  total_data_size_gb: number;
  migrated_data_size_gb: number;
  active_deployments: number;
  waves_summary: WaveSummary[];
}
export interface WaveListParams {
  status?: string;
  sort_by?: string;
  order?: string;
}