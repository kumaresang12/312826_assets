export const APPLICATION_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'failed', 'rollback'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const DATABASE_TYPE_OPTIONS = ['oracle', 'postgresql', 'mysql', 'mongodb', 'sql_server'] as const;
export type DatabaseType = typeof DATABASE_TYPE_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high', 'very_high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const DEPLOYMENT_STRATEGY_OPTIONS = ['blue_green', 'rolling', 'canary', 'recreate'] as const;
export type DeploymentStrategy = typeof DEPLOYMENT_STRATEGY_OPTIONS[number];
export const WAVE_STATUS_OPTIONS = ['planned', 'in_progress', 'completed', 'paused'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];
export const DEPLOYMENT_STATUS_OPTIONS = ['queued', 'running', 'success', 'failed', 'rolled_back'] as const;
export type DeploymentStatus = typeof DEPLOYMENT_STATUS_OPTIONS[number];

export interface ApplicationResponse {
  id: string;
  code: string;
  name: string;
  description: string | null;
  database_type: DatabaseType;
  data_size_gb: number;
  complexity: Complexity;
  wave_id: string | null;
  wave_name: string | null;
  status: ApplicationStatus;
  deployment_strategy: DeploymentStrategy;
  zero_downtime_required: boolean;
  dependencies: string[];
  last_deployment_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationCreate {
  code: string;
  name: string;
  description?: string;
  database_type: DatabaseType;
  data_size_gb: number;
  complexity?: Complexity;
  wave_id?: string | null;
  deployment_strategy?: DeploymentStrategy;
  zero_downtime_required?: boolean;
  dependencies?: string[];
}

export interface ApplicationUpdate {
  name?: string;
  description?: string;
  database_type?: DatabaseType;
  data_size_gb?: number;
  complexity?: Complexity;
  wave_id?: string | null;
  status?: ApplicationStatus;
  deployment_strategy?: DeploymentStrategy;
  zero_downtime_required?: boolean;
  dependencies?: string[];
}

export interface ApplicationListParams {
  search?: string;
  wave_id?: string;
  status?: ApplicationStatus | '';
  database_type?: DatabaseType | '';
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

export interface WaveResponse {
  id: string;
  name: string;
  description: string | null;
  start_date: string;
  end_date: string;
  status: WaveStatus;
  priority: number;
  application_count: number;
  total_data_size_gb: number;
  progress_percent: number;
  created_at: string;
  updated_at: string;
}

export interface WaveCreate {
  name: string;
  description?: string;
  start_date: string;
  end_date: string;
  priority?: number;
}

export interface WaveUpdate {
  name?: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  status?: WaveStatus;
  priority?: number;
}

export interface WaveListParams {
  status?: WaveStatus | '';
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

export interface DeploymentResponse {
  id: string;
  deployment_number: string;
  application_id: string;
  application_name: string;
  application_code: string;
  wave_id: string | null;
  wave_name: string | null;
  deployment_type: DeploymentStrategy;
  status: DeploymentStatus;
  started_at: string | null;
  completed_at: string | null;
  duration_seconds: number | null;
  notes: string | null;
  rollback_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface DeploymentCreate {
  application_id: string;
  deployment_type: DeploymentStrategy;
  notes?: string;
}

export interface DeploymentListParams {
  application_id?: string;
  wave_id?: string;
  status?: DeploymentStatus | '';
  deployment_type?: DeploymentStrategy | '';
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

export interface DashboardSummary {
  total_applications: number;
  migrated_applications: number;
  in_progress_applications: number;
  pending_applications: number;
  failed_applications: number;
  total_data_size_gb: number;
  migrated_data_size_gb: number;
  total_waves: number;
  completed_waves: number;
  active_waves: number;
  recent_deployments: DeploymentResponse[];
  overall_progress_percent: number;
}

export interface RollbackRequest {
  reason?: string;
}