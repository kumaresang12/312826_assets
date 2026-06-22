export const APPLICATION_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'validated', 'failed'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const WAVE_STATUS_OPTIONS = ['planned', 'in_progress', 'completed', 'on_hold'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];
export const DEPLOYMENT_STATUS_OPTIONS = ['queued', 'running', 'succeeded', 'failed', 'rolled_back'] as const;
export type DeploymentStatus = typeof DEPLOYMENT_STATUS_OPTIONS[number];
export const VALIDATION_STATUS_OPTIONS = ['pending', 'running', 'passed', 'failed'] as const;
export type ValidationStatus = typeof VALIDATION_STATUS_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high', 'very_high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const DATABASE_TYPE_OPTIONS = ['oracle', 'sql_server', 'postgresql', 'mysql', 'mongodb'] as const;
export type DatabaseType = typeof DATABASE_TYPE_OPTIONS[number];
export const DEPLOYMENT_TYPE_OPTIONS = ['blue_green', 'canary', 'rolling', 'recreate'] as const;
export type DeploymentType = typeof DEPLOYMENT_TYPE_OPTIONS[number];
export const VALIDATION_TYPE_OPTIONS = ['data_consistency', 'performance', 'integration', 'security'] as const;
export type ValidationType = typeof VALIDATION_TYPE_OPTIONS[number];
export const TARGET_ENVIRONMENT_OPTIONS = ['staging', 'production'] as const;
export type TargetEnvironment = typeof TARGET_ENVIRONMENT_OPTIONS[number];
export interface WaveResponse {
  id: string;
  name: string;
  description: string | null;
  wave_number: number;
  start_date: string;
  end_date: string;
  status: WaveStatus;
  application_count: number;
  created_at: string;
  updated_at: string;
}
export interface WaveCreate {
  name: string;
  description?: string;
  wave_number: number;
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
  data_volume_gb: number;
  complexity: Complexity;
  wave_id: string | null;
  wave_name: string | null;
  deployment_strategy: DeploymentType;
  requires_zero_downtime: boolean;
  dependencies: string[];
  status: ApplicationStatus;
  created_at: string;
  updated_at: string;
}
export interface ApplicationCreate {
  app_code: string;
  name: string;
  description?: string;
  database_type: DatabaseType;
  data_volume_gb: number;
  complexity: Complexity;
  wave_id?: string | null;
  deployment_strategy?: DeploymentType;
  requires_zero_downtime?: boolean;
  dependencies?: string[];
  status?: ApplicationStatus;
}
export interface ApplicationUpdate {
  name?: string;
  description?: string;
  data_volume_gb?: number;
  complexity?: Complexity;
  wave_id?: string | null;
  deployment_strategy?: DeploymentType;
  requires_zero_downtime?: boolean;
  dependencies?: string[];
  status?: ApplicationStatus;
}
export interface DeploymentResponse {
  id: string;
  application_id: string;
  application_name: string;
  deployment_type: DeploymentType;
  target_environment: TargetEnvironment;
  version: string | null;
  status: DeploymentStatus;
  notes: string | null;
  started_at: string | null;
  completed_at: string | null;
  rollback_reason: string | null;
  created_at: string;
  updated_at: string;
}
export interface DeploymentCreate {
  application_id: string;
  deployment_type: DeploymentType;
  target_environment: TargetEnvironment;
  version?: string;
  notes?: string;
}
export interface DeploymentUpdate {
  status?: DeploymentStatus;
  notes?: string;
  completed_at?: string | null;
}
export interface ValidationResponse {
  id: string;
  application_id: string;
  application_name: string;
  deployment_id: string | null;
  validation_type: ValidationType;
  status: ValidationStatus;
  result_details: string | null;
  notes: string | null;
  executed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ValidationCreate {
  application_id: string;
  deployment_id?: string | null;
  validation_type: ValidationType;
  notes?: string;
}
export interface ValidationUpdate {
  status?: ValidationStatus;
  result_details?: string;
  executed_at?: string | null;
}
export interface DashboardSummary {
  total_applications: number;
  applications_by_status: {
    pending: number;
    in_progress: number;
    migrated: number;
    validated: number;
    failed: number;
  };
  total_waves: number;
  waves_by_status: {
    planned: number;
    in_progress: number;
    completed: number;
    on_hold: number;
  };
  total_data_volume_gb: number;
  recent_deployments: DeploymentResponse[];
  recent_validations: ValidationResponse[];
}
export interface ApplicationListParams {
  search?: string;
  wave_id?: string;
  status?: ApplicationStatus;
  complexity?: Complexity;
  sort_by?: string;
  order?: 'asc' | 'desc';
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
export interface WaveListParams {
  status?: WaveStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface WaveListResponse {
  items: WaveResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DeploymentListParams {
  application_id?: string;
  status?: DeploymentStatus;
  deployment_type?: DeploymentType;
  sort_by?: string;
  order?: 'asc' | 'desc';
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
export interface ValidationListParams {
  application_id?: string;
  deployment_id?: string;
  status?: ValidationStatus;
  validation_type?: ValidationType;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ValidationListResponse {
  items: ValidationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}